"""Readers for the open dictionaries in data-raw/. Each returns plain Python data."""
import csv
import tarfile

from textnorm import norm, uz_to_latin

LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]
_WN_POS = {"noun": "noun", "verb": "verb", "adj": "adjective", "adv": "adverb"}
_WIKT_POS = {"noun": "noun", "verb": "verb", "adj": "adjective", "adv": "adverb", "prep": "preposition",
             "pron": "pronoun", "conj": "conjunction", "det": "determiner", "intj": "interjection",
             "num": "number", "phrase": "phrase", "prep_phrase": "phrase", "article": "determiner"}
_DEAD = {"obsolete", "archaic", "dated", "rare", "historical", "misspelling", "vulgar", "offensive", "slur"}


def load_levels(*paths) -> dict:
    """(word, pos) -> CEFR level. A word listed twice keeps its easiest level."""
    levels = {}
    for path in paths:
        with open(path, encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                level = (row["CEFR"] or "").strip()
                if level not in LEVELS:
                    continue
                for word in row["headword"].split("/"):
                    key = (norm(word), row["pos"].strip())
                    if key not in levels or LEVELS.index(level) < LEVELS.index(levels[key]):
                        levels[key] = level
    return levels


def load_synonyms(archive, limit=8) -> dict:
    """(word, pos) -> synonyms, those of the commonest meaning first."""
    result = {}
    with tarfile.open(archive) as tar:
        for name, pos in _WN_POS.items():
            sets = {}
            for line in tar.extractfile(f"dict/data.{name}").read().decode("utf-8").splitlines():
                if line.startswith("  "):
                    continue
                parts = line.split(" ")
                count = int(parts[3], 16)
                sets[parts[0]] = [parts[4 + 2 * i].split("(")[0].replace("_", " ") for i in range(count)]
            for line in tar.extractfile(f"dict/index.{name}").read().decode("utf-8").splitlines():
                if line.startswith("  "):
                    continue
                parts = line.split()
                word, found = parts[0].replace("_", " "), []
                for offset in parts[-int(parts[2]):]:
                    for other in sets[offset]:
                        if other.lower() != word and other not in found:
                            found.append(other)
                if found:
                    result[(norm(word), pos)] = found[:limit]
    return result


_SHORT = {"abbreviation", "initialism", "acronym", "contraction", "clipping", "ellipsis"}
_ODD = _DEAD | {"dialectal", "pronunciation-spelling", "nonstandard", "proscribed", "slang", "humorous", "euphemistic", "derogatory"}


def form_pairs(raw: dict):
    """(spelling, base word) for each inflected form or other spelling in one Wiktionary entry."""
    if raw.get("lang_code") != "en" or raw.get("pos") not in _WIKT_POS:
        return
    form = norm(raw["word"])
    for sense in raw.get("senses", []):
        tags = set(sense.get("tags", []))
        if tags & _ODD:
            continue
        other = [] if tags & _SHORT or len(form) < 4 else sense.get("alt_of", [])
        for target in sense.get("form_of", []) + other:
            base = norm(target.get("word") or "")
            if base and base != form:
                yield form, base


def slim_entry(raw: dict) -> dict | None:
    """The parts of one Wiktionary entry the site shows, or None when it is not useful."""
    pos = _WIKT_POS.get(raw.get("pos"))
    if raw.get("lang_code") != "en" or not pos:
        return None
    senses = []
    for sense in raw.get("senses", []):
        if not sense.get("glosses") or "form_of" in sense or "alt_of" in sense or _DEAD & set(sense.get("tags", [])):
            continue
        # Only examples written for the dictionary: quotations come from other people's books.
        examples = [e["text"] for e in sense.get("examples", [])
                    if e.get("type") == "example" and not e.get("ref") and 0 < len(e.get("text", "")) <= 160]
        senses.append({"gloss": sense["glosses"][-1], "example": examples[0] if examples else None})
    if not senses:
        return None
    translations, seen = [], set()
    for t in raw.get("translations", []) + [t for s in raw.get("senses", []) for t in s.get("translations", [])]:
        lang = t.get("code") or t.get("lang_code")
        if lang not in ("ru", "uz") or not t.get("word"):
            continue
        word = uz_to_latin(t["word"]) if lang == "uz" else t["word"]
        if (lang, norm(word)) not in seen:
            seen.add((lang, norm(word)))
            translations.append({"lang": lang, "word": word, "sense": t.get("sense")})
    ipa = {}
    for sound in raw.get("sounds", []):
        tags = set(sound.get("tags", []))
        if sound.get("ipa"):
            for label, names in (("uk", {"UK", "Received-Pronunciation"}), ("us", {"US", "General-American"})):
                if tags & names:
                    ipa.setdefault(label, sound["ipa"])
            ipa.setdefault("any", sound["ipa"])
    return {"word": raw["word"], "pos": pos, "ipa": ipa, "senses": senses[:12], "translations": translations}
