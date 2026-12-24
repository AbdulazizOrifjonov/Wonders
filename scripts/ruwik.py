"""Takes from the Russian Wiktionary extract (kaikki.org) what a dictionary of three languages needs:
python -I scripts/ruwik.py raw.jsonl.gz slim-ru.jsonl.gz
["en", word, pos, [russian meanings]] and ["ru", word, pos, {"en": [...], "uz": [...]}]"""
import gzip
import json
import re
import sys

POS = {"noun": "noun", "verb": "verb", "adj": "adjective", "adv": "adverb", "name": "name", "phrase": "phrase", "proverb": "proverb", "intj": "interjection",
       "prep": "preposition", "pron": "pronoun", "num": "numeral", "conj": "conjunction", "abbrev": "abbreviation"}
# Labels in front of a meaning ("амер. полит. ", "техн.: "): short words that end with a full stop.
LABEL = re.compile(r"^(?:(?:[а-яё-]{1,14}\.|[а-яё]{1,3}\.-[а-яё]+\.|и|или|также|то же)[,:]?\s+)+(?=\S)", re.I)


def meaning(text):
    text = LABEL.sub("", re.sub(r"\s+", " ", text).strip())
    return text.strip(" .;,:")


def main(source, target):
    count = {}
    with gzip.open(source, "rb") as f, gzip.open(target, "wt", encoding="utf-8", compresslevel=6) as out:
        for line in f:
            if b'"lang_code": "en"' not in line and b'"lang_code": "ru"' not in line:
                continue
            raw = json.loads(line)
            lang = raw.get("lang_code")
            if lang not in ("en", "ru") or not raw.get("word"):
                continue
            pos = POS.get(raw.get("pos"), "")
            senses = [s for s in raw.get("senses", []) if "form_of" not in s and "alt_of" not in s and "form-of" not in s.get("tags", [])]
            if lang == "en":
                found = [m for s in senses for m in map(meaning, s.get("glosses", [])[-1:]) if m]
                row = ["en", raw["word"], pos, found] if found else None
            else:
                far = {"en": [], "uz": []}
                for t in raw.get("translations", []):
                    if t.get("lang_code") in far and t.get("word") and t["word"] not in far[t["lang_code"]]:
                        far[t["lang_code"]].append(t["word"])
                row = ["ru", raw["word"], pos, far] if far["en"] or far["uz"] else None
            if row:
                count[lang] = count.get(lang, 0) + 1
                out.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(count)


main(*sys.argv[1:])
