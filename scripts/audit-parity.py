"""Audit the two public sites with read-only, rate-limited requests."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from contextlib import nullcontext
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from threading import Lock, local
from urllib.parse import quote, unquote, urljoin, urlsplit
import http.client
import json
import re
import time
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
RESULT = ROOT / "verification" / "public-parity.json"
SOURCE = "nafsihealth.com"
TARGET = "audit.nafsihealth.com"
SITES = {SOURCE, TARGET, "www.nafsihealth.com"}
MANIFEST = json.loads((ROOT / "content/routes.json").read_text())
VENDOR = json.loads((ROOT / "content/vendor.json").read_text())
VENDOR_PATHS = {path: address for address, path in VENDOR.items()}
IGNORE = {"script", "style", "noscript", "template"}
FIRST_PARTY_FIXES = {
    "/wp-content/uploads/2025/04/Icon-Stroke-7.png": "/wp-content/uploads/2026/09/Icon-Stroke-16.svg",
    "/wp-content/uploads/2025/04/Vector-22.png": "/wp-content/uploads/2026/09/Vector-33.svg",
    "/wp-content/uploads/2025/04/Icon-Stroke-8.png": "/wp-content/uploads/2026/09/Icon-Stroke-18.svg",
    "/wp-content/uploads/2025/04/Icon-Stroke-9.png": "/wp-content/uploads/2026/09/Icon-Stroke-19.svg",
}

connection_cache = local()
schedule = {}
schedule_lock = Lock()
wordpress_lock = Lock()


def request(host, path, method="GET"):
    with wordpress_lock if host == SOURCE else nullcontext():
        return _request(host, path, method)


def _request(host, path, method):
    handles = connection_cache.__dict__.setdefault("connections", {})
    encoded = quote(path, safe="/%:?&=+#,;@!$'()*[]-._~")
    for attempt in range(2):
        with schedule_lock:
            now = time.monotonic()
            start = max(now, schedule.get(host, now))
            schedule[host] = start + (0.17 if host == SOURCE else 0.085)
        time.sleep(max(0, start - time.monotonic()))
        if host not in handles:
            handles[host] = http.client.HTTPSConnection(host, timeout=18)
        conn = handles[host]
        try:
            conn.request(method, encoded, headers={
                "User-Agent": "Mozilla/5.0 NafsiParityAudit/1.0",
                "Accept-Encoding": "identity",
            })
            response = conn.getresponse()
            status, headers, body = response.status, dict(response.getheaders()), response.read()
            if status in (429, 502, 503, 504) and attempt == 0:
                time.sleep(1)
                continue
            return status, {key.lower(): value for key, value in headers.items()}, body
        except (OSError, http.client.HTTPException) as error:
            conn.close()
            handles.pop(host, None)
            if attempt != 0:
                return 0, {}, str(error).encode()
    raise RuntimeError("Retry exhausted")


def norm_text(text):
    return " ".join(text.split())


def normalize_url(value, path, vendor=True):
    if not value:
        return ""
    resolved = urlsplit(urljoin(f"https://{SOURCE}{path}", value))
    decoded = unquote(resolved.path)
    if vendor and resolved.hostname in SITES and decoded in VENDOR_PATHS:
        return normalize_url(VENDOR_PATHS[decoded], path, vendor=False)
    if resolved.hostname in SITES:
        return decoded + ("?" + resolved.query if resolved.query else "") + ("#" + resolved.fragment if resolved.fragment else "")
    return value if resolved.scheme in ("mailto", "tel", "data", "javascript") else resolved.geturl()


def media_urls(tag, attrs, path):
    if tag not in {"img", "source", "video", "audio", "track", "iframe", "embed", "object"}:
        return []
    references = []
    for key in ("src", "poster", "data-src", "data-lazy-src", "data", "srcset", "data-srcset"):
        value = attrs.get(key)
        if not value or value.startswith("data:"):
            continue
        if "srcset" in key:
            references.extend((tag, key, normalize_url(set_item.split()[0], path), attrs.get("alt") or "")
                              for set_item in value.split(",") if set_item.split())
        else:
            references.append((tag, key, normalize_url(value, path), attrs.get("alt") or ""))
    return references


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.body = False
        self.title = False
        self.ignored = []
        self.text = []
        self.title_parts = []
        self.meta = {}
        self.links = set()
        self.media = set()
        self.anchors = set()
        self.styles = set()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if self.ignored:
            if tag in IGNORE:
                self.ignored.append(tag)
            return
        if tag in IGNORE:
            self.ignored.append(tag)
            return
        if tag == "html":
            self.meta.update(lang=attrs.get("lang") or "", dir=attrs.get("dir") or "")
        if tag == "title":
            self.title = True
        if tag == "body":
            self.body = True
        if tag == "meta":
            name = attrs.get("name") or attrs.get("property")
            if name in ("description", "og:title", "og:description", "og:image", "og:url", "twitter:title", "twitter:description"):
                value = attrs.get("content") or ""
                self.meta[name] = normalize_url(value, self.path) if name in {"og:url", "og:image"} else norm_text(value)
        if tag == "link":
            rel = set((attrs.get("rel") or "").split())
            href = attrs.get("href")
            if rel.intersection({"canonical", "alternate"}) and ("canonical" in rel or attrs.get("hreflang")):
                self.meta["canonical" if "canonical" in rel else "hreflang-" + attrs["hreflang"]] = normalize_url(href, self.path)
            if "stylesheet" in rel and href:
                self.styles.add(normalize_url(href, self.path).split("?ver=")[0])
        if self.body:
            if tag in {"a", "area"} and attrs.get("href"):
                self.links.add(normalize_url(attrs["href"], self.path))
            if attrs.get("id") and not attrs["id"].startswith("forminator-field"):
                self.anchors.add(attrs["id"])
            self.media.update(media_urls(tag, attrs, self.path))

    def handle_endtag(self, tag):
        if self.ignored:
            if self.ignored[-1] == tag:
                self.ignored.pop()
            return
        if tag == "title":
            self.title = False
        elif tag == "body":
            self.body = False

    def handle_data(self, text):
        value = norm_text(text)
        if not value or self.ignored:
            return
        if self.title:
            self.title_parts.append(value)
        if self.body:
            self.text.append(value)


def document(path, raw):
    page = Document(path)
    page.feed(raw.decode("utf-8", errors="replace"))
    page.meta["title"] = norm_text(" ".join(page.title_parts))
    return page


def path_key(address):
    split = urlsplit(address)
    return unquote(split.path) + ("?" + split.query if split.query else "")


def read_sitemaps():
    pending = ["/sitemap_index.xml"]
    seen = set()
    results = {}
    paths = set()
    while pending:
        path = pending.pop()
        if path in seen:
            continue
        seen.add(path)
        old_status, _, original = request(SOURCE, path)
        new_status, _, copy = request(TARGET, path)
        results[path] = {"source": old_status, "audit": new_status, "bytesEqual": original == copy}
        if old_status != 200:
            continue
        tree = ET.fromstring(original)
        for entry in tree:
            location = entry.find("{*}loc")
            if location is None or not location.text or urlsplit(location.text).hostname not in SITES:
                continue
            if entry.tag.endswith("}sitemap"):
                pending.append(path_key(location.text))
            elif entry.tag.endswith("}url"):
                paths.add(path_key(location.text))
    return paths, results


def compare_page(path):
    old_status, old_headers, original = request(SOURCE, path)
    new_status, new_headers, copy = request(TARGET, path)
    result = {
        "path": path, "source": old_status, "audit": new_status,
        "robots": [old_headers.get("x-robots-tag"), new_headers.get("x-robots-tag")],
    }
    if old_status != 200 or new_status != 200:
        result["redirect"] = [old_headers.get("location"), new_headers.get("location")]
        return result
    source, audit = document(path, original), document(path, copy)
    result["textEqual"] = source.text == audit.text
    if not result["textEqual"]:
        diff_old, diff_new = Counter(source.text) - Counter(audit.text), Counter(audit.text) - Counter(source.text)
        result["textDelta"] = {"source": list(diff_old.keys())[:7], "audit": list(diff_new.keys())[:7]}
    for key in ("links", "media", "anchors", "styles"):
        first, second = getattr(source, key), getattr(audit, key)
        result[key + "Equal"] = first == second
        if first != second:
            result[key + "Delta"] = {"source": sorted(first - second)[:15], "audit": sorted(second - first)[:15],
                                     "counts": [len(first - second), len(second - first)]}
    result["metaEqual"] = source.meta == audit.meta
    if not result["metaEqual"]:
        result["metaDelta"] = {k: [source.meta.get(k), audit.meta.get(k)] for k in source.meta.keys() | audit.meta.keys()
                               if source.meta.get(k) != audit.meta.get(k)}
    return result


def audit_asset(file):
    path = "/" + file.relative_to(PUBLIC).as_posix()
    status, headers, data = request(TARGET, path)
    expected = file.read_bytes()
    return {"path": path, "http": status, "equal": status == 200 and sha256(data).digest() == sha256(expected).digest(),
            "type": headers.get("content-type"), "bytes": len(data)}


def public_media():
    endpoint = "/wp-json/wp/v2/media?per_page=100&_fields=source_url,media_details&lang=&page="
    first_status, headers, first_body = request(SOURCE, endpoint + "1")
    if first_status != 200:
        return {"http": first_status, "paths": []}
    pages = int(headers.get("x-wp-totalpages", "1"))
    records = json.loads(first_body)
    for number in range(2, pages + 1):
        status, _, body = request(SOURCE, endpoint + str(number))
        if status != 200:
            return {"http": status, "paths": []}
        records.extend(json.loads(body))
    urls = set()
    for record in records:
        fields = [record.get("source_url")]
        fields.extend(size.get("source_url") for size in (record.get("media_details") or {}).get("sizes", {}).values())
        urls.update(path_key(value) for value in fields if value and urlsplit(value).hostname in SITES)
    return {"http": 200, "records": len(records), "paths": sorted(urls)}


def compare_media(path):
    first, _, original = request(SOURCE, path)
    deployed = PUBLIC / urlsplit(path).path.lstrip("/")
    return {"path": path, "source": first, "file": deployed.is_file(),
            "equal": first == 200 and deployed.is_file() and sha256(original).digest() == sha256(deployed.read_bytes()).digest()}


def main():
    RESULT.parent.mkdir(exist_ok=True)
    sitemap_routes, sitemaps = read_sitemaps()
    media = public_media()
    pages = sorted(set(MANIFEST["pages"]) | sitemap_routes)
    print(f"Comparing {len(pages)} public routes and {len(sitemaps)} sitemaps", flush=True)
    with ThreadPoolExecutor(max_workers=6) as pool:
        page_results = list(pool.map(compare_page, pages))
        print(f"Completed all {len(page_results)} route comparisons", flush=True)
        files = sorted(file for file in PUBLIC.rglob("*") if file.is_file() and not file.name.startswith("."))
        previews = {pool.submit(audit_asset, file): "audit" for file in files}
        originals = {pool.submit(compare_media, path): "original" for path in media["paths"]}
        print(f"Checking {len(previews)} deployed assets and {len(originals)} current WordPress media paths", flush=True)
        asset_results, media_results = [], []
        for future in as_completed(previews | originals):
            target = asset_results if future in previews else media_results
            target.append(future.result())
        special_paths = ["/ar/", "/blogs/", "/wp-sitemap.xml", "/wp-json/", "/feed/"]
        specials = list(pool.map(compare_page, special_paths))
    known = []
    for old, replacement in FIRST_PARTY_FIXES.items():
        source, _, _ = request(SOURCE, old, "HEAD")
        target, _, _ = request(TARGET, replacement, "HEAD")
        known.append({"source": old, "sourceStatus": source, "auditReplacement": replacement, "auditStatus": target})
    _, _, original_robots = request(SOURCE, "/robots.txt")
    _, _, audit_robots = request(TARGET, "/robots.txt")
    report = {
        "source": f"https://{SOURCE}", "audit": f"https://{TARGET}",
        "testedAtUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "sitemapCounts": {"live": len(sitemap_routes), "imported": len(MANIFEST["pages"])},
        "sitemaps": sitemaps, "pages": page_results, "specialPaths": specials,
        "deploymentAssets": sorted(asset_results, key=lambda entry: entry["path"]),
        "sourceMedia": {"http": media["http"], "records": media.get("records"), "assets": sorted(media_results, key=lambda entry: entry["path"])},
        "replacedArabicFilterIcons": known,
        "robots": {"source": original_robots.decode("utf-8", "replace"), "audit": audit_robots.decode("utf-8", "replace")},
    }
    RESULT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for key in ("text", "links", "media", "anchors", "meta", "styles"):
        equal = sum(entry.get(key + "Equal") is True for entry in page_results)
        print(f"{key}: {equal}/{len(page_results)} routes", flush=True)
    print(f"Deployed asset byte matches: {sum(x['equal'] for x in asset_results)}/{len(asset_results)}", flush=True)
    print(f"Live media byte matches: {sum(x['equal'] for x in media_results)}/{len(media_results)}", flush=True)


if __name__ == "__main__":
    main()
