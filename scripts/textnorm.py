"""Text rules shared by the dictionary build: one spelling per word, whatever the keyboard."""
import re
import unicodedata

_APOSTROPHES = dict.fromkeys(map(ord, "\u2019\u2018\u02bb\u02bc`\u00b4\u02b9"), "'")
_STRESS = {0x0300: None, 0x0301: None}
_CYRILLIC = re.compile(r"[\u0400-\u04ff]")
_UZ_ONLY = re.compile(r"[ўқғҳ]")
_UZ_LATIN = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "ё": "yo", "ж": "j", "з": "z",
    "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p",
    "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "x", "ц": "s", "ч": "ch",
    "ш": "sh", "ъ": "'", "ь": "", "э": "e", "ю": "yu", "я": "ya", "ў": "o'", "қ": "q",
    "ғ": "g'", "ҳ": "h", "ы": "i", "щ": "sh",
}


def norm(text: str) -> str:
    """Search key: lower case, one apostrophe, no stress marks, ё as е, single spaces."""
    bare = unicodedata.normalize("NFD", text).translate(_STRESS)
    bare = unicodedata.normalize("NFC", bare).lower().translate(_APOSTROPHES)
    return " ".join(bare.replace("ё", "е").split())


def query_langs(query: str) -> list[str]:
    """Languages a query can be written in, most likely first."""
    q = query.lower()
    if _UZ_ONLY.search(q):
        return ["uz"]
    return ["ru", "uz"] if _CYRILLIC.search(q) else ["en", "uz"]


def uz_to_latin(text: str) -> str:
    """Uzbek Cyrillic to Latin; text already in Latin comes back unchanged."""
    out, prev = [], ""
    for ch in unicodedata.normalize("NFC", text).lower():
        if ch == "е":
            out.append("ye" if not prev.isalpha() or prev in "аеёиоуўэюяъь" else "e")
        else:
            out.append(_UZ_LATIN.get(ch, ch))
        prev = ch
    return "".join(out)
