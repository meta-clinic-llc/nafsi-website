"""Save the original public fonts, Swiper files, and clinician portraits locally."""
import concurrent.futures
import hashlib
import json
import pathlib
import re
import urllib.parse as url
import urllib.request as http
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parents[1]
ALLOWED = {
    "cdn.jsdelivr.net": ("/npm/swiper@11/",),
    "fonts.googleapis.com": ("/css",),
    "fonts.gstatic.com": ("/",),
    "nafsihealth-files-eu.s3.eu-central-1.amazonaws.com": ("/doctor_profile/image/", "/nafsi_doctor_images_2026/"),
    "secure.gravatar.com": ("/avatar/",),
}
URL = re.compile(r'(?:https?:)?//[^<>"\x27\x60\\\s)]+')
USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36"


def normalize(address):
    return "https:" + address if address.startswith("//") else address


def allowed(address):
    parts = url.urlsplit(address)
    prefixes = ALLOWED.get(parts.hostname, ())
    return parts.scheme == "https" and parts.path.startswith(prefixes)


def embedded_addresses(text):
    cleaned = text.replace("\\/", "/").replace("&amp;", "&")
    for match in URL.finditer(cleaned):
        address = normalize(match[0].rstrip(",;"))
        if allowed(address):
            yield address


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if value and name in ("href", "src", "srcset", "data-src", "data-srcset", "poster", "style"):
                self.urls.update(embedded_addresses(value))


def fetch(address):
    request = http.Request(address, headers={"User-Agent": USER_AGENT})
    with http.urlopen(request, timeout=30) as response:
        return response.headers.get_content_type(), response.read()


def write_asset(address, mime, raw):
    suffix = pathlib.PurePosixPath(url.urlsplit(address).path).suffix
    if mime == "text/css":
        suffix = ".css"
    elif not re.fullmatch(r'\.[A-Za-z0-9]{1,8}', suffix):
        suffix = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}.get(mime, "")
    filename = hashlib.sha256(address.encode()).hexdigest()[:20] + suffix
    output = ROOT / "public" / "vendor" / filename
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(raw)
    return "/vendor/" + filename


def main():
    references = References()
    for page in (ROOT / "content" / "pages").glob("*.html"):
        source = page.read_text()
        references.feed(source)
        references.urls.update(embedded_addresses(source))
    try:
        page = 1
        while True:
            _, directory = fetch(f"https://api.nafsihealth.com/api/public/therapists?page={page}&pageSize=20")
            references.urls.update(embedded_addresses(directory.decode("utf-8")))
            if page >= json.loads(directory)["meta"]["totalPages"]:
                break
            page += 1
    except OSError as error:
        print("Optional directory portraits:", error)
    known, stylesheets, errors = {}, {}, {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        pending = set(references.urls)
        while pending:
            tasks = {pool.submit(fetch, address): address for address in pending}
            pending = set()
            for task in concurrent.futures.as_completed(tasks):
                address = tasks[task]
                try:
                    mime, raw = task.result()
                    if mime in ("text/html", "application/json"):
                        raise ValueError("Unexpected MIME type " + mime)
                    known[address] = write_asset(address, mime, raw)
                    if mime == "text/css":
                        css = raw.decode("utf-8")
                        stylesheets[address] = css
                        pending.update(embedded_addresses(css))
                except (OSError, ValueError) as error:
                    errors[address] = str(error)
            pending.difference_update(known.keys() | errors.keys())
    for address, css in stylesheets.items():
        for remote, local in known.items():
            css = css.replace(remote, local)
        (ROOT / "public" / known[address].lstrip("/")).write_text(css)
    (ROOT / "content" / "vendor.json").write_text(json.dumps(known, indent=2) + "\n")
    (ROOT / ".migration" / "vendor-errors.json").write_text(json.dumps(errors, indent=2) + "\n")
    print(f"Local vendor assets: {len(known)}, unavailable: {len(errors)}", flush=True)


if __name__ == "__main__":
    main()
