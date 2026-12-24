"""Builds the Wonders dictionary: one SQLite file with every entry and every searchable spelling."""
import csv
import gzip
import itertools
import json
import pathlib
import re
import sqlite3
import sys
import unicodedata

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sources import LEVELS, load_levels, load_synonyms
from textnorm import norm, uz_to_latin

SCHEMA = """
CREATE TABLE entry (id INTEGER PRIMARY KEY, word TEXT NOT NULL, key TEXT NOT NULL, pos TEXT NOT NULL,
  level TEXT, ipa TEXT NOT NULL, senses TEXT NOT NULL, synonyms TEXT NOT NULL, curated INTEGER NOT NULL);
CREATE TABLE term (lang TEXT NOT NULL, key TEXT NOT NULL, word TEXT NOT NULL, entry_id INTEGER NOT NULL, n INTEGER NOT NULL,
  rank INTEGER NOT NULL);  -- easier levels have a lower rank, so the index alone can sort a search
"""
# Accent spellings and lookalikes Wiktionary lists as forms, found by reading every pair of two everyday words.
NOT_FORMS = {tuple(pair.split(">")) for pair in "as>a break>brake code>cod crater>creature his>hi mark>march mine>mien news>new relative>relatively rise>rice rite>right round>around toll>tell word>worth wrap>rap".split()}
FORMS = "CREATE TABLE form (key TEXT NOT NULL, base TEXT NOT NULL, PRIMARY KEY (key, base)) WITHOUT ROWID;"
INDEXES = "CREATE INDEX term_key ON term (lang, key, n, rank, entry_id); CREATE INDEX term_entry ON term (entry_id); CREATE INDEX entry_key ON entry (key); CREATE INDEX entry_level ON entry (level) WHERE level IS NOT NULL; CREATE INDEX entry_curated ON entry (key) WHERE curated = 1;"
# Ready lists for the profile, the journey and the spelling help. Without them a page reads tens of thousands
# of scattered rows, which takes half a minute on an ordinary hard disk.
_WORDS = "(SELECT json_group_array(word) FROM (SELECT word FROM term WHERE entry_id = best.id AND lang = '{}' ORDER BY n))"
READY = f"""
DROP TABLE IF EXISTS level_word; DROP TABLE IF EXISTS near;
CREATE TABLE level_word (level TEXT NOT NULL, place INTEGER NOT NULL, word TEXT NOT NULL, uz TEXT NOT NULL, ru TEXT NOT NULL, PRIMARY KEY (level, place)) WITHOUT ROWID;
INSERT INTO level_word SELECT best.level, best.place, e.word, {_WORDS.format("uz")}, {_WORDS.format("ru")} FROM (
  SELECT min(e.id) AS id, e.level, row_number() OVER (PARTITION BY e.level ORDER BY max(e.curated) DESC, (min(e.id) * 7919) % 10007, e.key) AS place
  FROM entry e WHERE e.level IS NOT NULL AND EXISTS (SELECT 1 FROM term t WHERE t.entry_id = e.id AND t.lang <> 'en') GROUP BY e.level, e.key) best
  JOIN entry e ON e.id = best.id WHERE best.place <= 300;
CREATE TABLE near (key TEXT NOT NULL PRIMARY KEY, word TEXT NOT NULL) WITHOUT ROWID;
INSERT INTO near SELECT t.key, min(t.word) FROM entry e JOIN term t ON t.entry_id = e.id WHERE e.level IS NOT NULL AND t.n < 3 GROUP BY t.key;
"""
_UZ_POS = {"noun": "noun", "verb": "verb", "adj": "adjective", "adv": "adverb"}


def read_english(path):
    """The file scripts/slim.py makes from the raw Wiktionary extract."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            yield json.loads(line)


def read_forms(path):
    """The (form, base) pairs scripts/forms.py makes."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            yield tuple(line.rstrip("\n").split("\t"))


def read_uzbek(path):
    """(uzbek word, pos, english words it is glossed with)"""
    with open(path, encoding="utf-8") as f:
        for line in f:
            raw = json.loads(line)
            pos = _UZ_POS.get(raw.get("pos"))
            if not pos:
                continue
            english = []
            for sense in raw.get("senses", []):
                if "form_of" in sense or "alt_of" in sense:
                    continue
                for gloss in sense.get("glosses", []):
                    for part in re.split(r"[,;]", re.sub(r"\([^)]*\)", "", gloss)):
                        english.append(re.sub(r"^(to|an?|the) ", "", part.strip()))
            if english:
                yield uz_to_latin(raw["word"]), pos, [e for e in english if e]


def read_curated(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def read_own_uzbek(folder):
    """Translations written for Wonders: "[pos]" lines, then "word: tarjima, tarjima | word: tarjima"."""
    own = {}
    for path in sorted(pathlib.Path(folder).glob("*.txt")):
        pos = None
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.startswith("["):
                pos = line.strip("[]")
                continue
            for cell in filter(None, line.split(" | ")):
                word, _, uz = cell.partition(": ")
                own[norm(word), pos] = split_words(uz)
    return own


def read_names(path):
    """Words that Wiktionary's extract leaves out (months, countries, "a lot of"): "[pos] meaning" lines, then
    "word: uzbek = russian = own meaning | word: ...". Under "[form]" stand "form: base" pairs."""
    names, forms, pos, meaning = {}, [], None, ""
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("["):
            pos, _, meaning = line[1:].partition("]")
            continue
        for cell in filter(None, line.split(" | ")):
            word, _, rest = cell.partition(": ")
            if pos == "form":
                forms.append((word, rest))
                continue
            uz, ru, *own = rest.split(" = ")
            if (word, pos) in names:
                raise ValueError(f"{path.name}: {word} ({pos}) is written twice")
            names[word, pos] = {"uz": split_words(uz), "ru": split_words(ru), "gloss": own[0] if own else meaning.strip()}
    return names, forms


def read_fixes(folder):
    """Better first translations: "[pos]" lines, then "word: uzbek | russian ; word: ...". "-" keeps a side, "=" replaces it."""
    fixes = {}
    for path in sorted(pathlib.Path(folder).glob("*.txt")):
        pos = None
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.startswith("["):
                pos = line.strip("[]")
                continue
            for cell in filter(None, line.split(" ; ")):
                word, _, sides = cell.partition(": ")
                uz, _, ru = sides.partition(" | ")
                key = norm(word), pos
                if key in fixes:
                    raise ValueError(f"{path.name}: {word} ({pos}) is written twice")
                fixes[key] = {lang: ("" if text.strip() == "-" else text.strip()) for lang, text in (("uz", uz), ("ru", ru))}
    return fixes


# Swear words have no place among the translations of a site that children learn from.
_RUDE = re.compile(r"(?:^|[\s-])(?:(?:за|вы|на|про|при|у|об|объ|подъ|отъ|разъ|съ|пере|до|недо|по|о|из|изъ|въ|долбо|рас)?[её]б(?!он|ол|ну)[а-яё]*"
                   r"|[а-яё]*(?<!стра)(?<!пси)ху[йеёяи][а-яё]*|[а-яё]*пизд[а-яё]*|бля(?:$|[\s!дт])[а-яё]*|муд(?:ак|ил|о[зх])[а-яё]*|залуп[а-яё]*"
                   r"|[а-яё]*срать(?:ся)?|сра(?:ка|ч|ль)[а-яё]*|дроч[а-яё]*|манд(?:а|ы|е|ой|авошк[а-яё]*)|шлюх[а-яё]*|жоп[а-яё]*|говн[а-яё]*|дерьм[а-яё]*"
                   r"|г[оа]ндон[а-яё]*|пид[оа]р[а-яё]*|трах(?:ать|нуть|ал)[а-яё]*|член[ао]сос[а-яё]*|минет[а-яё]*)(?:$|[^а-яё])", re.I)

_RUDE_UZ = {"am", "jalab", "qo'toq", "qo'toqbosh", "bo'q"}


def usable(word, lang):
    """Leaves out swear words, notes and other alphabets that slipped into the Wiktionary translations."""
    if lang == "ru" and _RUDE.search(tidy(word, "ru")) or lang == "uz" and tidy(word, "uz") in _RUDE_UZ:
        return False
    return not re.search(r"[^\u0000-\u024f\u02bb\u02bc\u2018\u2019]" if lang == "uz" else r"[A-Za-z]{2}|^-", word)


def split_words(text):
    """Splits at commas, but not at those inside brackets."""
    return [w.strip() for w in re.split(r",(?![^(]*\))", text) if w.strip()]


def tidy(word, lang):
    """One spelling on screen: plain apostrophes in Uzbek, no stress marks in Russian."""
    if lang == "uz":
        for turkish, uzbek in (("ş", "sh"), ("ç", "ch"), ("ö", "o'"), ("ğ", "g'"), ("ı", "i"), ("ü", "u")):
            word = word.replace(turkish, uzbek)
        return re.sub("[\u02bb\u02bc\u2018\u2019`\u00b4]", "'", word)
    return unicodedata.normalize("NFC", re.sub("[\u0300\u0301]", "", unicodedata.normalize("NFD", word)))


def build(out, english, uzbek=(), levels=None, synonyms=None, curated=(), own_uzbek=None, forms=(), fixes=None, names=None):
    levels, synonyms, own_uzbek, fixes = levels or {}, synonyms or {}, own_uzbek or {}, fixes or {}
    build.unused_fixes = set(fixes)
    names, named = names or {}, set()
    mine = {(norm(r["word"]), r["pos"]): r for r in curated}
    from_uzbek = {}
    for word, pos, glosses in uzbek:
        for gloss in glosses:
            from_uzbek.setdefault((norm(gloss), pos), []).append(word)
    pathlib.Path(out).unlink(missing_ok=True)
    db = sqlite3.connect(out)
    db.executescript(SCHEMA + FORMS)
    done = set()

    def add(entry):
        key, pos = norm(entry["word"]), entry["pos"]
        first = (key, pos) not in done
        done.add((key, pos))
        own = mine.get((key, pos)) if first else None
        words = {"uz": [], "ru": []}
        if own:
            for lang in words:
                words[lang] += split_words(own[lang])
        if first:
            words["uz"] += own_uzbek.get((key, pos), [])
        for t in entry["translations"]:
            if usable(t["word"], t["lang"]):
                words[t["lang"]].append(tidy(t["word"], t["lang"]))
        if first:
            words["uz"] += [w for w in from_uzbek.get((key, pos), []) if usable(w, "uz")]
        if first and (key, pos) in fixes:
            build.unused_fixes.discard((key, pos))
            for lang, text in fixes[key, pos].items():
                if text:
                    words[lang] = split_words(text.lstrip("=")) + ([] if text.startswith("=") else words[lang])
        senses = entry["senses"]
        name = names.get((entry["word"], pos)) if (entry["word"], pos) not in named else None  # capitals count: "Turkey" is not "turkey"
        if name:
            named.add((entry["word"], pos))
            for lang in words:
                words[lang] = name[lang] + words[lang]
            senses = senses or [{"gloss": name["gloss"], "example": None}]
        if own:
            senses = [{"gloss": None, "example": own["example"], "uz": own["example_uz"], "ru": own["example_ru"]}] + senses
        level = levels.get((key, pos)) if first else None
        rank = 2 * (LEVELS.index(level) if level else len(LEVELS)) + (not own)
        entry_id = db.execute(
            "INSERT INTO entry (word, key, pos, level, ipa, senses, synonyms, curated) VALUES (?,?,?,?,?,?,?,?)",
            (entry["word"], key, pos, level, json.dumps(entry["ipa"], ensure_ascii=False),
             json.dumps(senses, ensure_ascii=False), json.dumps(synonyms.get((key, pos), []), ensure_ascii=False), int(bool(own)))).lastrowid
        db.execute("INSERT INTO term VALUES ('en', ?, ?, ?, 0, ?)", (key, entry["word"], entry_id, rank))
        for lang, found in words.items():
            unique = {norm(w): tidy(w, lang) for w in reversed(found) if norm(w)}
            order = sorted(unique, key=lambda k: [norm(w) for w in found].index(k))
            db.executemany("INSERT INTO term VALUES (?, ?, ?, ?, ?, ?)",
                           [(lang, k, unique[k], entry_id, n, rank) for n, k in enumerate(order)])

    for entry in english:
        add(entry)
    for (key, pos), row in mine.items():
        if (key, pos) not in done:
            add({"word": row["word"], "pos": pos, "ipa": {}, "senses": [], "translations": []})
    for word, pos in names:
        if (word, pos) not in named:
            add({"word": word, "pos": pos, "ipa": {}, "senses": [], "translations": []})
    db.executescript(INDEXES)
    known, common = {k for k, _ in done}, {norm(word) for word, _ in levels}
    # An everyday word never leads to a rare one: "mine" is not shown as a form of "mien".
    db.executemany("INSERT OR IGNORE INTO form VALUES (?, ?)", ((f, b) for f, b in ((norm(f), norm(b)) for f, b in forms) if f != b and b in known and (f, b) not in NOT_FORMS and (b in common or f not in common)))
    db.executescript(READY)
    db.commit()
    return db


def search(db, query, langs, limit=30):
    """Exact spelling first, then words that begin with the query, easier levels before harder ones."""
    q = norm(query)
    if not q:
        return []
    marks = ",".join("?" * len(langs))
    return db.execute(
        f"""SELECT t.lang, t.word, e.word, e.pos, e.level FROM term t JOIN entry e ON e.id = t.entry_id
            WHERE t.lang IN ({marks}) AND t.key >= ? AND t.key < ?
            ORDER BY t.key <> ?, t.n > 0, t.rank, length(t.key), t.key, e.id LIMIT ?""",
        (*langs, q, q + "\U0010ffff", q, limit)).fetchall()


if __name__ == "__main__":
    raw, out = pathlib.Path(sys.argv[1]), sys.argv[2]
    root = pathlib.Path(__file__).resolve().parents[1]
    names, more = read_names(root / "data/names.txt")
    db = build(out, read_english(raw / "wiktionary-en/slim.jsonl.gz"), read_uzbek(raw / "wiktionary-uz/uz.jsonl"),
               load_levels(raw / "cefr/cefrj.csv", raw / "cefr/octanove.csv"),
               load_synonyms(raw / "wordnet/WNdb-3.0.tar.gz"), read_curated(root / "data/curated.tsv"), read_own_uzbek(root / "data/uz"),
               itertools.chain(read_forms(raw / "wiktionary-en/forms.tsv.gz"), more), read_fixes(root / "data/fix"), names)
    print("fixes without a word", sorted(build.unused_fixes))
    print("entries", db.execute("SELECT count(*) FROM entry").fetchone()[0])
    print("forms", db.execute("SELECT count(*) FROM form").fetchone()[0])
    print("terms", dict(db.execute("SELECT lang, count(*) FROM term GROUP BY lang").fetchall()))
