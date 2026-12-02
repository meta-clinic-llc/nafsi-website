"""Capture the public Nafsi website and its first-party assets into the local project."""
import concurrent.futures
import hashlib
import json
import pathlib
import re
import urllib.error
import urllib.parse as url
import urllib.request as http
import xml.etree.ElementTree as XML
from collections import deque
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORIGIN = "https://nafsihealth.com"
HOSTS = {"nafsihealth.com", "www.nafsihealth.com"}
ASSET_DIRS = ("/wp-content/", "/wp-includes/")
ASSET_EXTENSION = re.compile(
    r'\.(?:avif|webp|png|jpe?g|svg|ico|gif|bmp|css|m?js|woff2?|ttf|otf|eot|mp[34]|webm|'
    r'vtt|pdf|xsl|json|wasm)(?:$|\?)', re.I
)
STATIC_URL = re.compile(r'(?:https?:)?//(?:www\.)?nafsihealth\.com/[^\s<>"\x27\\`]+', re.I)
CSS_URL = re.compile(r'''url\(\s*(['"]?)(.*?)\1\s*\)|@import\s*(['"])(.*?)\3''', re.I)
DISCOVERY_LIMIT = 750


def path_of(value):
    return url.unquote(url.urlsplit(value).path)


def first_party(value):
    return url.urlsplit(value).hostname in HOSTS


def resolved(value, base):
    value = value.strip().replace("\\/", "/")
    if not value or value.startswith(("#", "data:", "mailto:", "tel:", "javascript:", "blob:")):
        return None
    absolute = url.urlsplit(url.urljoin(base, value))
    if absolute.hostname not in HOSTS:
        return None
    return url.urlunsplit(("https", "nafsihealth.com", url.quote(url.unquote(absolute.path), safe="/:@!$&'()*+,;=-._~"), absolute.query, ""))


def route_key(address):
    parts = url.urlsplit(address)
    return path_of(address).rstrip("/") + "/" + ("?" + parts.query if parts.query else "")


def acceptable_page(address):
    parts = url.urlsplit(address)
    path = parts.path
    if (path.startswith(ASSET_DIRS + ("/wp-admin", "/wp-json", "/cdn-cgi", "/feed", "/."))
            or path.endswith((".php", ".xml", ".txt", "/feed/")) or ASSET_EXTENSION.search(path)):
        return False
    if not parts.query:
        return True
    fields = url.parse_qs(parts.query)
    return bool((set(fields) == {"id"} and path.rstrip("/") in (
        "/therapist-profile", "/ar/%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D9%84%D8%AC",
    )) or set(fields) in ({"p"}, {"page_id"}))


def acceptable_asset(address):
    path = path_of(address)
    return bool(ASSET_EXTENSION.search(path) and not path.startswith(("/wp-json", "/cdn-cgi")))


class Links(HTMLParser):
    def __init__(self, base):
        super().__init__(convert_charrefs=True)
        self.base = base
        self.pages = set()
        self.assets = set()

    def asset(self, value):
        address = resolved(value, self.base)
        if address and acceptable_asset(address):
            self.assets.add(address)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("a", "area") and attrs.get("href"):
            address = resolved(attrs["href"], self.base)
            if address and acceptable_page(address):
                self.pages.add(address)
        if tag == "link" and attrs.get("href"):
            relation = set((attrs.get("rel") or "").split())
            if relation.intersection({"canonical", "alternate", "next", "prev"}) and (
                    "canonical" in relation or "next" in relation or "prev" in relation or attrs.get("hreflang")):
                address = resolved(attrs["href"], self.base)
                if address and acceptable_page(address):
                    self.pages.add(address)
            self.asset(attrs["href"])
        for name, value in attrs.items():
            if not value:
                continue
            if name in ("src", "poster", "data-src", "data-lazy-src", "data-bg", "data-background-image", "href"):
                self.asset(value)
            if "srcset" in name and not value.startswith("data:"):
                for candidate in value.split(","):
                    if fields := candidate.split():
                        self.asset(fields[0])
            if name == "style":
                for match in CSS_URL.finditer(value):
                    self.asset(match[2] or match[4])


class PublicRedirectOnly(http.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, message, headers, newurl):
        if not first_party(newurl):
            return None
        return super().redirect_request(req, fp, code, message, headers, newurl)


# Keep every request anonymous. Only follow redirects inside the same public site.
opener = http.build_opener(PublicRedirectOnly())


def fetch(address):
    request = http.Request(address, headers={"User-Agent": "Mozilla/5.0 NafsiMigration/1.0", "Accept": "*/*"})
    with opener.open(request, timeout=25) as response:
        return response.geturl(), response.headers.get_content_type(), response.read()


def read_public_feed(seed):
    assets, routes, failed = set(), set(), {}
    pending = deque([ORIGIN + seed])
    seen = set()
    while pending:
        address = pending.popleft()
        if address in seen:
            continue
        seen.add(address)
        try:
            _, _, data = fetch(address)
            dest = ROOT / "public" / path_of(address).lstrip("/")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            tree = XML.fromstring(data)
        except (OSError, XML.ParseError) as error:
            failed[address] = str(error)
            continue
        for element in tree.iter():
            if not element.tag.endswith("}loc") or not element.text:
                continue
            discovered = resolved(element.text, address)
            if not discovered:
                continue
            if path_of(discovered).endswith(".xml") and not acceptable_asset(discovered):
                pending.append(discovered)
            elif acceptable_asset(discovered):
                assets.add(discovered)
            elif acceptable_page(discovered):
                routes.add(discovered)
    return assets, routes, failed


def parse_page(address):
    final, kind, raw = fetch(address)
    if kind != "text/html":
        raise ValueError("Unexpected response type " + kind)
    site = Links(final)
    html = raw.decode("utf-8")
    site.feed(html)
    for match in STATIC_URL.finditer(html.replace("\\/", "/").replace("&quot;", '"')):
        site.asset(match[0].split("&amp;")[0].rstrip("),.;]}"))
    return final, html, site


def write_page(address, html):
    file = hashlib.sha256(route_key(address).encode()).hexdigest()[:20] + ".html"
    (ROOT / "content" / "pages" / file).write_text(html, encoding="utf-8")
    return file


def download_asset(address):
    path = path_of(address)
    target = ROOT / "public" / path.lstrip("/")
    if not target.resolve().is_relative_to((ROOT / "public").resolve()):
        raise ValueError("Asset is outside public root")
    if target.is_file():
        raw = target.read_bytes()
    else:
        _, content_type, raw = fetch(address)
        if content_type == "text/html" and path.endswith((".js", ".css", ".woff2", ".svg")):
            raise ValueError("Received HTML instead of an asset")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
    if path.lower().endswith(".css"):
        text = raw.decode("utf-8", errors="replace")
        return {value for m in CSS_URL.finditer(text)
                if (value := resolved(m[2] or m[4], address)) and acceptable_asset(value)}
    return set()


def batch(pool, job, items):
    futures = {pool.submit(job, item): item for item in items}
    for future in concurrent.futures.as_completed(futures):
        item = futures[future]
        try:
            yield item, future.result(), None
        except (OSError, ValueError) as error:
            yield item, None, str(error)


def main():
    (ROOT / "content" / "pages").mkdir(parents=True, exist_ok=True)
    (ROOT / ".migration").mkdir(exist_ok=True)
    assets, routes, errors = read_public_feed("/sitemap_index.xml")
    print(f"Discovered {len(routes)} sitemap routes and {len(assets)} sitemap assets", flush=True)
    routes.update(ORIGIN + route for route in ("/", "/ar/", "/therapists/", "/articles/"))
    routes_done, asset_paths = set(), {}
    manifest, redirects = {}, {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
        while routes:
            round_routes = []
            for address in sorted(routes):
                key = route_key(address)
                if key not in routes_done:
                    if len(routes_done) >= DISCOVERY_LIMIT:
                        raise RuntimeError("Discovery limit reached without exhausting public links")
                    round_routes.append(address)
                    routes_done.add(key)
            routes = set()
            for address, result, error in batch(pool, parse_page, round_routes):
                if error:
                    errors[address] = error
                    continue
                final, document, found = result
                source_key, final_key = route_key(address), route_key(final)
                if source_key != final_key:
                    redirects[source_key] = final_key
                if final_key not in manifest:
                    manifest[final_key] = write_page(final, document)
                routes_done.add(final_key)
                routes.update(found.pages)
                assets.update(found.assets)
            print(f"Read {len(routes_done)} candidates, captured {len(manifest)} pages and {len(assets)} asset URLs", flush=True)
        for address in sorted(assets):
            asset_paths.setdefault(path_of(address), address)
        completed = set()
        while todo := {address for path, address in asset_paths.items() if path not in completed}:
            completed.update(map(path_of, todo))
            for address, dependencies, error in batch(pool, download_asset, todo):
                if error:
                    errors[address] = error
                    continue
                for dependency in dependencies:
                    asset_paths.setdefault(path_of(dependency), dependency)
            print(f"Copied {len(completed)} of {len(asset_paths)} discovered first-party asset paths", flush=True)
    for name in ("robots.txt",):
        _, _, raw = fetch(ORIGIN + "/" + name)
        (ROOT / ".migration" / name).write_bytes(raw)
    (ROOT / "content" / "routes.json").write_text(json.dumps(
        {"pages": manifest, "redirects": redirects}, ensure_ascii=False, indent=2) + "\n")
    (ROOT / ".migration" / "capture-report.json").write_text(json.dumps(
        {"routes": len(manifest), "redirects": len(redirects), "assets": len(asset_paths), "errors": errors},
        ensure_ascii=False, indent=2) + "\n")
    print(f"Finished with {len(errors)} missing or failed URLs", flush=True)


if __name__ == "__main__":
    main()
