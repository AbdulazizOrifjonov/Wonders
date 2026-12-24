"""Reads the Uzbek Wiktionary (pages-articles.xml.bz2 of dumps.wikimedia.org): a Russian-Uzbek and an Uzbek-Russian dictionary.
python -I scripts/uzwik.py pages.xml.bz2 uzwik.jsonl.gz
["ru", word, pos, uzbek translations, other forms] and ["uz", word, pos, russian translations, []]"""
import bz2
import gzip
import html
import json
import re
import sys

# Notes of the printed dictionaries: {{izoh|...}} holds grammar and labels, {{tarjmisoli|...}} an example whose translation follows up to the next ";".
NOTE = re.compile(r"\{\{\s*izoh\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}", re.S)
EXAMPLE = re.compile(r"\{\{\s*tarjmisoli\s*\|(?:[^{}]|\{\{[^{}]*\}\})*\}\}", re.S)
RU_POS = [("noun", r"^\s*(?:[мжс]|мн)\b\.?"), ("verb", r"\b(?:сов|несов)\."), ("adverb", r"\bнареч"), ("adjective", r"\bприл"), ("interjection", r"\bмежд"), ("preposition", r"\bпредлог"), ("conjunction", r"\bсоюз"), ("pronoun", r"\bмест"), ("numeral", r"\bчисл")]
# Not a translation but a remark on grammar, or a pointer to another word.
REMARK = re.compile(r"(?:см|страд|возвр|понуд|взаимн|прил|прич|уменьш|уменьш\.-ласк|ум|ласк|сравн|соотв|тж|однокр|многокр|безл|и\. д|им\. д|деепр|понуд\.-страд|отвл|увел|притяж|исх|дат|мест\.-исх|осн)\. ", re.I)


def clean(text):
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]", "\x03\\1", text)  # \x03: a link, and links stand only on translations
    text = re.sub(r"</?br ?/?>|\n", "\n", text)
    return re.sub(r"</?b ?/?>|'''?|</?i ?/?>|</?ref[^>]*>|&nbsp;|^#+", "", text, flags=re.M)


def cut(text, linked):
    """Translations of one numbered meaning: "aniq ravshan; burro, dona-dona; <example> ..." gives the three.
    A translated example may hold a ";" of its own: behind the first example only linked words are taken, when the article has links."""
    found, seen = [], False
    for piece in re.split(r"[;\n]|//|◊", text):
        if "\x01" in piece:  # an example starts here: what stands behind it is its translation
            piece, seen = piece.split("\x01")[0], True
        elif seen and linked and "\x03" not in piece:
            continue
        piece = re.sub(r"\([^()]*\)", " ", piece)
        piece = re.sub(r"(?:^|(?<=\s))(?:i|ili|и|или)\s*\x02", " ", piece.replace("\x03", ""))  # "i" between two notes
        piece = re.sub(r"[()\x02]", " ", piece)
        for word in piece.split(","):
            word = re.sub(r"\s+", " ", word).strip(" .:*=-–—!?\"«»")
            if word and not re.search(r"[{}|\[\]<>=\x01#~]|\d", word):
                found.append(word)
    return found


def article(body):
    """(notes, translations) of the text under a headword."""
    body = body.split("*")[0]  # what follows a star are idioms
    notes = " ".join(NOTE.findall(body))
    body = EXAMPLE.sub("\x01", body)
    body = NOTE.sub(" \x02 ", body)
    body = re.sub(r"\{\{\s*tarjmisoli", "\x01", body)
    body = re.sub(r"\{\{[^{}]*\}\}", " ", body)
    return clean(notes).replace("\x03", ""), body


def meanings(body):
    out, body = [], clean(body)
    linked = "\x03" in body
    for part in re.split(r"(?:(?<=\s)|(?<=^)|(?<=>))(?:\d{1,2}|[IVX]{1,4})[.)]?\s+", body):
        if REMARK.match(part.strip(" \x02\x03")):
            continue
        for word in cut(part, linked):
            if word not in out:
                out.append(word)
    return out


def section(text, name):
    found = re.search(r"^=+\s*" + name + r"\s*=+\s*$(.*?)(?=^=|\Z)", text, re.M | re.S)
    return found.group(1).strip() if found else ""


CYR = re.compile(r"^[а-яё][а-яё -]*$", re.I)
UZ_TAIL = [("verb", r"moq$"), ("adverb", r"(?:cha|larcha|ona)$")]


def russian(title, text):
    body = section(text, "Maʼnosi")
    if not body:
        return None
    head = re.match(r"(?:\s*(?:<b>.*?</b>|'''.*?''')\s*,?)+", body, re.S)
    rest = body[head.end():] if head else body
    notes, rest = article(rest)
    adjective = bool(head and re.search(r"-(?:ая|яя|ья|ое|ее)\b", head.group(0)))
    pos = "adjective" if adjective else next((p for p, mark in RU_POS if re.search(mark, notes.strip())), "")
    found = [w for w in meanings(rest) if not re.search(r"[А-Яа-яЁё]", w) and len(w) < 60]
    if pos == "verb":  # an Uzbek verb in a dictionary always ends so; anything else is a piece of an example
        found = [w for w in found if w.endswith("moq")]
    see = re.search(r"\bсм\.\s*([а-яё-]+)", clean(NOTE.sub(r" \1 ", body)).replace("\x03", ""), re.I)
    return [title, pos, found[:12], see.group(1) if see and not found else ""]


def uzbek(title, text):
    found, see = [], ""
    for body in re.findall(r"^\|\s*ru\s*=\s*(.*?)(?=^\||^\}\}\s*$|\Z)", text, re.M | re.S):
        if not body.strip():
            continue
        lines = re.sub(r"^\s*(?:<b>|''')\s*(.*?)(?:</?br ?/?>|\n|(?=</b>)|(?=\d))", "", body, count=1, flags=re.S)  # the headword itself
        notes, rest = article(lines)
        words = [w for w in meanings(rest) if re.search(r"[А-Яа-яЁё]", w) and not re.search(r"[A-Za-z]", w) and len(w) < 60]
        if title.endswith("moq"):
            words = [w for w in words if re.search(r"(?:ть|ти|чь)(?:ся|сь)?(?:\s|$)", w)]
        found += [w for w in words if w not in found]
        point = re.match(r"\s*=\s*([a-zʻʼ'’ -]+)", clean(NOTE.sub(" ", lines)).replace("\x03", ""), re.I)
        if point and not words:
            see = point.group(1).strip()
    pos = next((p for p, tail in UZ_TAIL if re.search(tail, title)), "")
    return [title, pos, found[:12], see]


def main(source, target):
    count = {}
    data = bz2.open(source, "rb").read().decode("utf-8")
    with gzip.open(target, "wt", encoding="utf-8") as out:
        for page in re.finditer(r"<page>(.*?)</page>", data, re.S):
            page = page.group(1)
            if "<ns>0</ns>" not in page or "<redirect" in page:
                continue
            title = html.unescape(re.search(r"<title>(.*?)</title>", page).group(1))
            text = re.search(r"<text[^>]*>(.*?)</text>", page, re.S)
            text = html.unescape(text.group(1)) if text else ""
            rows = []
            if "{{-ru-}}" in text and CYR.match(title):
                rows.append(("ru", russian(title, text)))
            if "{{-uz-}}" in text:
                rows.append(("uz", uzbek(title, text)))
            for lang, row in rows:
                if row and (row[2] or row[3]):
                    count[lang] = count.get(lang, 0) + 1
                    out.write(json.dumps([lang, *row], ensure_ascii=False) + "\n")
    print(count)


if __name__ == "__main__":
    main(*sys.argv[1:])
