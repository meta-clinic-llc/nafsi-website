"""Extract only display fields from the locally archived public clinician profiles."""
from html import unescape
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import re

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "content/routes.json").read_text())["pages"]
VENDOR = json.loads((ROOT / "content/vendor.json").read_text())

# These stable slugs were supplied by the site team. Existing names can be edited independently.
SLUGS = {
    "6ade6dcace2302c21fb79967": "ayesha-abdulla",
    "6a686d90df2787af76ec31a9": "ayesha-ali-aljaberi",
    "665aeddc023d0b1a2f5bbcfd": "dana-ihsan",
    "6acdd5c680bd05527160fe3e": "layth-sahib",
    "6a35110ddf2787af76ec31a1": "fatima-abu-haliqa",
    "6640d952fb71e306c5c8489a": "greta-lomurno",
    "66fc02eeb5ed104fd0b915ea": "haifa-bitar",
    "6a9ee2c40e6d54331df3fb74": "hanadi-alsallakh",
    "665aeddc023d0b1a2f5bbd09": "hanan-hussein-ahmed",
    "665aeddc023d0b1a2f5bbd02": "kais-mahod",
    "66fbe3e10f0b778fd045b13f": "khaled-hassan",
    "6a95645834183820c124d52a": "lilian-banin",
    "6a68785cdf2787af76ec31b0": "mahra-alkaabi",
    "68f22ca4aa2d1a24decb6e86": "maya-zaghloul",
    "667eceb268ff905a4c7771ef": "mazen-hamoudi",
    "6afc88f071659ed2df5832e5": "mohamad-alsaadi",
    "6810897f24919d44a38cb112": "mohammed-zoraykat",
    "69d666167e03b6ca49964035": "muhammad-ali-ilyas",
    "6640d952fb71e306c5c848c4": "nathalie-syriani",
    "6640d952fb71e306c5c848ab": "rita-zakhour",
    "679b4475098ae627348bbeb8": "rosine-jiguerian-moughalian",
    "66bb07c2142bb97822d1e7ab": "safa-abdul-javad",
    "6aec5319ce2302c21fb799bc": "sarika-bapuji",
    "66bb07c2142bb97822d1e7b4": "wafa-farid",
    "6a8456676b3a9037cb21f308": "zahir-vally",
}
LOCALES = {"en": "/therapist-profile/", "ar": "/ar/المعالج/"}


def plain(markup):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", markup)).split())


def extracted(identifier, language):
    filename = MANIFEST[f"{LOCALES[language]}?id={identifier}"]
    raw = (ROOT / "content/pages" / filename).read_text()
    first_heading = re.search(r"<h1\b[^>]*>(.*?)</h1>", raw, re.S)
    if not first_heading:
        raise ValueError(f"Missing name for {identifier} in {language}")
    name = plain(first_heading[1])
    region = raw[first_heading.end():first_heading.end() + 14000]
    role = re.search(r'<div\b[^>]*data-id="6538bde"[^>]*>(.*?)</div>', region, re.S)
    details = [plain(item) for item in re.findall(r'<p\b[^>]*class="[^"]*elementor-icon-box-description[^"]*"[^>]*>(.*?)</p>', region, re.S)]
    if not role or len(details) < 3:
        raise ValueError(f"Missing clinician details for {identifier} in {language}: {details!r}")
    title = plain(role[1]).replace("Clinical Psycologist", "Clinical Psychologist")
    return name, title, details[:3], region


def localized_image(region, identifier):
    for address in re.findall(r'<img\b[^>]*\ssrc="([^"]+)"', region):
        address = unescape(address)
        candidate = VENDOR.get(address)
        parts = urlsplit(address)
        if candidate is None and parts.hostname == "nafsihealth.com":
            candidate = unquote(parts.path)
        if candidate and (ROOT / "public" / candidate.lstrip("/")).is_file():
            return candidate
    raise ValueError(f"No local portrait for {identifier}")


def main():
    profiles = []
    for identifier, slug in SLUGS.items():
        locales = {}
        for language in LOCALES:
            name, title, (experience, languages, rating), region = extracted(identifier, language)
            experience_years = re.fullmatch(r"\s*(\d+)\s*(?:yrs|years)?\s*", experience)
            rating_value = re.fullmatch(r"\d(?:\.\d+)?", rating)
            if language == "en":
                picture = localized_image(region, identifier)
                book = re.search(r'\bhref="(https://wa\.me/[^"]+)"', region)
                booking = unescape(book[1]) if book else "https://onelink.to/z798kn"
            locales[language] = {
                "name": name, "role": title, "experienceYears": int(experience_years[1]) if experience_years else None,
                "languages": languages, "rating": rating_value[0] if rating_value else None,
            }
        profiles.append({"id": identifier, "slug": slug, "image": picture, "booking": booking, **locales})

    if len({profile["slug"] for profile in profiles}) != len(SLUGS):
        raise ValueError("Therapist slugs must be unique")
    (ROOT / "content/therapists.json").write_text(json.dumps(profiles, ensure_ascii=False, indent=2) + "\n")
    print(f"Extracted {len(profiles)} profiles in two languages")


if __name__ == "__main__":
    main()
