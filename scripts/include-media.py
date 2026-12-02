"""Include original published media and derivatives found in the WordPress media index."""
import json
import pathlib
import shutil
from urllib.parse import unquote, urlsplit

root = pathlib.Path(__file__).resolve().parents[1]
source = root / ".migration" / "asset-source"
target = root / "public"
media = []
for name in ("media-page-1-full.json", "media-page-2.json"):
    media.extend(json.loads((root / ".migration" / name).read_text()))

copied, missing = set(), set()
for item in media:
    entries = [item.get("source_url")]
    details = item.get("media_details") or {}
    entries.extend(size.get("source_url") for size in details.get("sizes", {}).values())
    for address in filter(None, entries):
        parts = urlsplit(address)
        path = unquote(parts.path).lstrip("/")
        if parts.hostname != "nafsihealth.com" or not path.startswith("wp-content/uploads/"):
            continue
        original = source / path
        destination = target / path
        if destination.is_file():
            copied.add(path)
        elif original.is_file() and original.resolve().is_relative_to(source.resolve()):
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(original, destination)
            copied.add(path)
        else:
            missing.add(path)
print(f"{len(media)} media records, {len(copied)} public originals/variants present, {len(missing)} absent")
(root / ".migration" / "media-report.json").write_text(json.dumps(
    {"records": len(media), "present": len(copied), "missing": sorted(missing)}, ensure_ascii=False, indent=2
) + "\n")
