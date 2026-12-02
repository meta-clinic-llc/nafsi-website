"""Capture public therapist profiles reached through later directory pages."""
import concurrent.futures
import json
from urllib.error import HTTPError
from urllib.parse import urljoin
import capture

root = capture.ROOT
manifest_path = root / "content" / "routes.json"
manifest = json.loads(manifest_path.read_text())
doctor_ids = set()
page = 1
while True:
    _, _, body = capture.fetch(
        f"https://api.nafsihealth.com/api/public/therapists?page={page}&pageSize=20"
    )
    directory = json.loads(body)
    doctor_ids.update(entry["id"] for entry in directory["data"])
    if page >= directory["meta"]["totalPages"]:
        break
    page += 1

addresses = set()
for doctor_id in doctor_ids:
    for prefix in ("/therapist-profile/", "/ar/المعالج/"):
        path = f"{prefix}?id={doctor_id}"
        if path not in manifest["pages"]:
            addresses.add(capture.resolved(path, capture.ORIGIN))

assets = set()
with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
    for address, result, error in capture.batch(pool, capture.parse_page, addresses):
        if error:
            raise RuntimeError(f"{address}: {error}")
        final, document, found = result
        key = capture.route_key(final)
        manifest["pages"][key] = capture.write_page(final, document)
        assets.update(found.assets)

    statuses = {"/404-preview/": ("/migration-not-found-3427/", 404), "/blogs/": ("/blogs/", 410)}
    for key, (path, status) in statuses.items():
        address = urljoin(capture.ORIGIN, path)
        try:
            capture.fetch(address)
        except HTTPError as error:
            if error.code not in ((404, 410) if key == "/404-preview/" else (status,)):
                raise
            document = error.read().decode("utf-8")
            scan = capture.Links(address)
            scan.feed(document)
            assets.update(scan.assets)
            manifest.setdefault("errors", {})[key] = {
                "status": error.code, "filename": capture.write_page(urljoin(capture.ORIGIN, key), document)
            }

    unique = {capture.path_of(address): address for address in assets}
    for address, _, error in capture.batch(pool, capture.download_asset, unique.values()):
        if error:
            print("Asset pending:", address, error)

manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
print(f"{len(doctor_ids)} clinicians, captured {len(addresses)} additional profile URLs")
