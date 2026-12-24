"""Builds the Wonders dictionary: one SQLite file with every entry and every searchable spelling."""
import csv
import gzip
import itertools
import json
import pathlib
import math
import re
import sqlite3
import sys
import unicodedata
import zlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import more
from sources import LEVELS, load_levels, load_synonyms
from textnorm import norm, uz_to_latin

# An entry belongs to the language of its headword. Its translations stand in it one per line, the best first; `guess` says which of
# them nobody has checked (1 Uzbek, 2 Russian). `more` holds sound, meanings and synonyms, packed small: see `pack`.
SCHEMA = """
CREATE TABLE entry (id INTEGER PRIMARY KEY, lang TEXT NOT NULL, word TEXT NOT NULL, key TEXT NOT NULL, pos TEXT NOT NULL, level TEXT,
  rank INTEGER NOT NULL, curated INTEGER NOT NULL, guess INTEGER NOT NULL, uz TEXT NOT NULL, ru TEXT NOT NULL, en TEXT NOT NULL, more BLOB);
CREATE TABLE term (lang TEXT NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL, rank INTEGER NOT NULL, entry_id INTEGER NOT NULL,
  PRIMARY KEY (lang, key, n, rank, entry_id)) WITHOUT ROWID;  -- Uzbek and Russian spellings; English is found in entry
CREATE TABLE book (name TEXT PRIMARY KEY, value BLOB NOT NULL) WITHOUT ROWID;
"""
# Accent spellings and lookalikes Wiktionary lists as forms, found by reading every pair of two everyday words.
NOT_FORMS = {tuple(pair.split(">")) for pair in "as>a break>brake code>cod crater>creature his>hi mark>march mine>mien news>new relative>relatively rise>rice rite>right round>around toll>tell word>worth wrap>rap".split()}
FORMS = "CREATE TABLE form (key TEXT NOT NULL, base TEXT NOT NULL, PRIMARY KEY (key, base)) WITHOUT ROWID;"
INDEXES = """CREATE INDEX entry_key ON entry (lang, key, rank); CREATE INDEX entry_curated ON entry (key) WHERE curated = 1;
CREATE TABLE level_word (level TEXT NOT NULL, place INTEGER NOT NULL, word TEXT NOT NULL, uz TEXT NOT NULL, ru TEXT NOT NULL, PRIMARY KEY (level, place)) WITHOUT ROWID;
CREATE TABLE near (key TEXT NOT NULL PRIMARY KEY, word TEXT NOT NULL) WITHOUT ROWID;"""
# Places in the order of results (lib/dictionary.ts knows them too): levelled English words 0-11, an Uzbek or a Russian headword 12, other
# English words 13-29, names 30, what an Uzbek or a Russian headword is translated with 40.
HEAD, NAME, FAR = 12, 30, 40
UNSURE = 100  # added to the place `n` of a spelling that nobody has checked: it is found after the others, and dictation does not trust it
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
                   r"|г[оа]ндон[а-яё]*|пид[оа]р[а-яё]*|трах(?:ать|нуть|ал)[а-яё]*|член[ао]сос[а-яё]*|минет[а-яё]*|[её]бну[а-яё]+|педрил[а-яё]*|мудо|целк[аиуой]+)(?:$|[^а-яё])", re.I)

_RUDE_UZ = {"am", "jalab", "jalablik", "qo'toq", "qo'toqbosh", "qo'toq bosh", "bo'q", "ko't", "sikmoq", "sikish", "manjalaqi", "haromi"}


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


def lists(db):
    """Ready lists for the profile, the journey and the spelling help. Without them a page reads tens of thousands of scattered
    rows, which takes half a minute on an ordinary hard disk."""
    as_json = lambda text: json.dumps(text.split("\n") if text else [], ensure_ascii=False)
    for level in LEVELS:
        best = {}
        for row in db.execute("SELECT id, key, word, uz, ru, curated FROM entry WHERE level = ? AND (uz <> '' OR ru <> '') ORDER BY id", (level,)):
            first = best.setdefault(row[1], [row, 0])
            first[1] = max(first[1], row[5])
        order = sorted(best.values(), key=lambda b: (-b[1], (b[0][0] * 7919) % 10007, b[0][1]))[:300]
        db.executemany("INSERT INTO level_word VALUES (?, ?, ?, ?, ?)", [(level, n, b[0][2], as_json(b[0][3]), as_json(b[0][4])) for n, b in enumerate(order, 1)])
    near = {}
    for word, uz, ru in db.execute("SELECT word, uz, ru FROM entry WHERE lang = 'en' AND (level IS NOT NULL OR rank < ? AND guess = 0 AND uz <> '' AND ru <> '') ORDER BY level IS NULL, id", (HEAD + 5,)):
        for w in [word, *uz.split("\n")[:3], *ru.split("\n")[:3]]:
            if w:
                near[norm(w)] = min(near.get(norm(w), w), w)
    db.executemany("INSERT INTO near VALUES (?, ?)", near.items())


def pack(more_of, book):
    """The long part of an entry: JSON, deflated with a ready list of usual phrases, about a third of its size."""
    if not any(more_of.values()):
        return None
    z = zlib.compressobj(9, zlib.DEFLATED, -15, 9, zlib.Z_DEFAULT_STRATEGY, book) if book else zlib.compressobj(9, zlib.DEFLATED, -15)
    return z.compress(long_part(more_of)) + z.flush()


def unpack(blob, book):
    return json.loads(zlib.decompressobj(-15, zdict=book).decompress(blob)) if blob else {}


def long_part(more_of):
    return json.dumps({k: v for k, v in more_of.items() if v}, ensure_ascii=False, separators=(",", ":")).encode()


def survey(path, every=9000):
    """Every English word of the extract, and the phrases that `pack` starts from."""
    words, sample = set(), []
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for i, line in enumerate(f):
            words.add(json.loads(line[8:line.index('", "pos"') + 1]))
            if i % every == every // 2:
                e = json.loads(line)
                sample.append(long_part({"ipa": e["ipa"], "senses": slim_senses(e["senses"])}))
    return words, b"".join(sample)[-32000:]


def slim_senses(senses):
    return [{k: v for k, v in s.items() if v} for s in senses]


def other_spelling(word, bases):
    """"recognise" is "recognize" and "went" is "go": the dictionary has them. "Glasses" are not only more than one glass."""
    return any(not (word.startswith(base[:-1]) and word.endswith(("s", "ed", "ing", "er", "est"))) for base in bases)


def build(out, english, uzbek=(), levels=None, synonyms=None, curated=(), own_uzbek=None, forms=(), fixes=None, names=None, evidence=None, heads=(), titles=(), usual=None, book=b""):
    """`evidence` (more.Evidence) adds what the less sure sources know; `heads` are (lang, word, pos, uz, ru, en) entries with an Uzbek or a
    Russian headword; `titles` are (english, uzbek, russian) names; `usual` tells how often an English word is used."""
    levels, synonyms, own_uzbek, fixes, usual = levels or {}, synonyms or {}, own_uzbek or {}, fixes or {}, usual or {}
    build.unused_fixes = set(fixes)
    names, named = names or {}, set()
    mine = {(norm(r["word"]), r["pos"]): r for r in curated}
    from_uzbek = {}
    for word, pos, glosses in uzbek:
        for gloss in glosses:
            from_uzbek.setdefault((norm(gloss), pos), []).append(word)
    pathlib.Path(out).unlink(missing_ok=True)
    db = sqlite3.connect(out)
    db.executescript("PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF;" + SCHEMA + FORMS)
    db.execute("INSERT INTO book VALUES ('phrases', ?)", (book,))
    done = set()

    def one_each(found, lang):
        """Each word once, in the order of its first place."""
        unique = {}
        for w in found:
            if norm(w):
                unique.setdefault(norm(w), tidy(w, lang))
        return unique

    def insert(lang, word, key, pos, level, rank, own, guess, words, more_of, hidden=None, first_n=0):
        found = {l: one_each(words.get(l, []), l) for l in ("uz", "ru", "en")}
        entry_id = db.execute("INSERT INTO entry (lang, word, key, pos, level, rank, curated, guess, uz, ru, en, more) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
                              (lang, word, key, pos, level, rank, own, guess, *("\n".join(found[l].values()) for l in ("uz", "ru", "en")), pack(more_of, book))).lastrowid
        for l in ("uz", "ru"):
            if l == lang:
                db.execute("INSERT INTO term VALUES (?, ?, ?, ?, ?)", (l, key, UNSURE if pos == "interjection" else 0, rank, entry_id))  # "hov!" is a word, but in dictation mostly a slip
                continue
            doubt = UNSURE if guess & (1 if l == "uz" else 2) else 0
            keys = [(k, doubt) for k in found[l]] + [(k, UNSURE) for k in dict.fromkeys(map(norm, (hidden or {}).get(l, []))) if k and k not in found[l]]
            db.executemany("INSERT INTO term VALUES (?, ?, ?, ?, ?)", [(l, k, n + first_n + unsure, rank if lang == "en" else FAR, entry_id) for n, (k, unsure) in enumerate(keys)])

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
            senses = senses or [{"gloss": name["gloss"]}]
        if own:
            senses = [{"example": own["example"], "uz": own["example_uz"], "ru": own["example_ru"]}] + senses
        level = levels.get((key, pos)) if first else None
        guess, hidden = 0, {}
        if evidence and (entry["word"], pos) not in asked:  # capitals count here as well
            asked.add((entry["word"], pos))
            known_ru = [w for w in evidence.ru(entry["word"], pos) if usable(w, "ru")]
            title = evidence.title_ru.get(entry["word"]) if pos == "noun" else None
            if not words["ru"] and not known_ru and title:
                known_ru, guess = [title], 2
            if words["ru"] and level:  # a learner's word keeps its checked translations; the others only help to find it
                hidden["ru"] = known_ru
            else:
                words["ru"] += known_ru[:8]
            likely, sure = evidence.uz(entry["word"], pos, words["ru"] or known_ru)
            likely = [w for w in likely if usable(w, "uz")]
            if pos == "noun" and entry["word"] in evidence.title_uz and entry["word"][:1].isupper():  # a place has one name; WordNet adds the country
                likely = [evidence.title_uz[entry["word"]]]
            if words["uz"]:
                hidden["uz"] = [w for w in likely if norm(w) in sure]
            elif likely:
                words["uz"], guess = likely, guess | 1
        rank = 2 * LEVELS.index(level) + (not own) if level else HEAD + 1 + (not own) + usual.get(key, 7) + (0 if words["uz"] or words["ru"] else 8)
        insert("en", entry["word"], key, pos, level, rank, int(bool(own)), guess, words,
               {"ipa": entry["ipa"], "senses": slim_senses(senses), "synonyms": synonyms.get((key, pos), []) if first else []}, hidden)

    asked = set()  # what the evidence was already asked about
    for entry in english:
        add(entry)
    bare = lambda word, pos: {"word": word, "pos": pos, "ipa": {}, "senses": [], "translations": []}
    for (key, pos), row in mine.items():
        if (key, pos) not in done:
            add(bare(row["word"], pos))
    for word, pos in names:
        if (word, pos) not in named:
            add(bare(word, pos))
    known, common = {k for k, _ in done}, {norm(word) for word, _ in levels}
    # An everyday word never leads to a rare one: "mine" is not shown as a form of "mien".
    db.executemany("INSERT OR IGNORE INTO form VALUES (?, ?)", ((f, b) for f, b in ((norm(f), norm(b)) for f, b in forms) if f != b and b in known and (f, b) not in NOT_FORMS and (b in common or f not in common)))
    if evidence:  # English words that only the other sources have
        for word, pos in dict.fromkeys([*evidence.en_ru, *evidence.wordnet]):
            key = norm(word)
            if pos and (key, pos) not in done and not (pos == "phrase" and key in known) and re.fullmatch(r"[A-Za-z][A-Za-z' -]+", word) and not other_spelling(key, [b for b, in db.execute("SELECT base FROM form WHERE key = ?", (key,))]):
                add(bare(word, pos))
    db.executescript(INDEXES)
    for title, uz, ru in titles:
        key = norm(title)
        if (key, "name") not in done and (key, "noun") not in done and not _RUDE.search(ru):
            done.add((key, "name"))
            insert("en", title, key, "name", None, NAME, 0, 0, {"uz": [uz] if uz else [], "ru": [ru] if ru else []}, {})
    for lang, word, pos, uz, ru, en in heads:
        if usable(word, lang):
            uz = [w for w in uz if len(w) > 1 or w == "u"]
            words = {"uz": [w for w in uz if usable(w, "uz")][:8], "ru": [w for w in ru if usable(w, "ru")][:8]}
            found = [] if en else db.execute("SELECT e.word, t.n FROM term t JOIN entry e ON e.id = t.entry_id WHERE t.lang = ? AND t.key = ? AND e.lang = 'en' AND length(e.word) > 1 ORDER BY t.n >= ?, t.n > 0, t.rank, t.n LIMIT 6", (lang, norm(word), UNSURE)).fetchall()
            words["en"] = list(dict.fromkeys(en or [w for w, n in found if n < UNSURE] or [w for w, _ in found]))[:4]
            if any(words[l] for l in ("uz", "ru", "en") if l != lang):
                insert(lang, tidy(word, lang), norm(word), pos, None, HEAD, 0, 0, words, {}, first_n=1)
    lists(db)
    db.commit()
    db.execute("VACUUM")
    return db


def search(db, query, langs, limit=30):
    """Exact spelling first, then words that begin with the query, easier levels before harder ones: (language, english word, pos, level)"""
    q, found = norm(query), []
    if not q:
        return []
    for lang in langs:
        table = "SELECT 'en', word, pos, level, key, 0 AS n, rank, id FROM entry WHERE lang = 'en'" if lang == "en" else \
            f"SELECT t.lang, e.word, e.pos, e.level, t.key, t.n, t.rank, e.id FROM term t JOIN entry e ON e.id = t.entry_id WHERE t.lang = '{lang}'"
        found += db.execute(f"SELECT * FROM ({table}) WHERE key >= ? AND key < ?", (q, q + "\U0010ffff")).fetchall()
    found.sort(key=lambda r: (r[4] != q, r[5] > 0, r[6], len(r[4]), r[4], r[7]))
    return [r[:4] for r in found[:limit]]


def how_usual(path):
    """0 for the most frequent words of film subtitles, 6 for rare ones."""
    with open(path, encoding="utf-8") as f:
        return {word: min(6, int(math.log2(1 + n / 2500))) for n, word in enumerate(line.split(" ")[0] for line in itertools.islice(f, 200_000))}


def wiki_names(raw, words, evidence, room):
    """First the titles that are words of the dictionary go to `evidence`; what is left are names, the best known first."""
    names = {}
    for uz, en, ru, count in more.read_titles(raw / "uzwiki/titles.tsv", 3):
        uz, ru = more.uzbek(uz), more.flip(ru)
        word = more.match_title(en, words) if en else None
        if word:
            low = word != en
            if low and norm(uz) == norm(en):  # the title of a film or a book that nobody translated
                continue
            evidence.title_uz.setdefault(word, more.small(uz) if low else uz)
            if ru:
                evidence.title_ru.setdefault(word, more.small(ru) if low else ru)
        elif en and (ru or norm(uz) != norm(en) or count >= 15):
            names[en] = (count + 100, uz, ru)
    for ru, en, count in more.read_titles(raw / "ruwiki/titles.tsv", 2):
        if "," in en:
            continue
        ru, word = more.flip(ru), more.match_title(en, words)
        if word:
            low = word != en
            if not low or norm(ru) != norm(en):
                evidence.title_ru.setdefault(word, more.small(ru) if low else ru)
        elif en not in names and count >= 12:
            names[en] = (count, "", ru)
    # First names. "Rose" is not "rose": only the same capitals count.
    people = {en: ["", ru, count] for ru, en, count in more.read_first_names(raw / "ruwiki/titles.tsv", 2) if en and re.search("[а-яё]", ru.lower())}
    for uz, en, ru, count in more.read_first_names(raw / "uzwiki/titles.tsv", 3):
        if en:
            old = people.setdefault(en, ["", ru, count])
            old[0], old[1] = more.uzbek(uz), old[1] or ru
    for en, (uz, ru, count) in people.items():
        if en in words:
            for known, title in ((evidence.title_uz, uz), (evidence.title_ru, ru)):
                if title:
                    known.setdefault(en, title)
        elif en not in names:
            names[en] = (count + 100, uz, ru)
    best = sorted(names, key=lambda w: -names[w][0])[:room]
    return [(en, names[en][1], names[en][2]) for en in best]


def own_heads(raw, ru_uz, uz_ru, ru_far, words):
    """Entries whose headword is Russian or Uzbek."""
    pos_of = {}
    for word, pos in ru_uz:
        pos_of.setdefault(norm(word), pos)
    russian = {k: list(v) for k, v in ru_uz.items()}
    for (word, pos), far in ru_far.items():
        if far["uz"]:
            old = russian.get((word, pos), [])
            russian[word, pos] = old + [w for w in far["uz"] if w not in old]
    spelled = {norm(word) for word, _ in russian}
    for word, found in sorted(more.read_panlex(raw / "panlex/uzn.tsv", raw / "panlex/rus-uz.tsv").items(), key=lambda x: -sum(x[1].values())):
        good = [w for w, _ in found.most_common(3) if more.clean_uz(w)]
        if norm(word) not in spelled and good:
            spelled.add(norm(word))
            russian[word, ""] = good
    for (word, pos), found in russian.items():
        yield "ru", word, pos, found, [], ru_far.get((word, pos), {}).get("en", [])
    spelled |= {norm(word) for word, _ in russian}
    for (word, pos), far in ru_far.items():  # Russian words that lead to English ones the dictionary does not have
        if norm(word) not in spelled and far["en"] and not any(w in words for w in far["en"]):
            yield "ru", word, pos, [], [], far["en"]
    for (word, pos), found in uz_ru.items():
        yield "uz", word, pos or pos_of.get(norm(found[0]), ""), [], found, []


if __name__ == "__main__":
    raw, out = pathlib.Path(sys.argv[1]), sys.argv[2]
    room = int(sys.argv[3]) if len(sys.argv) > 3 else 380_000  # how many names of people, places and works
    root = pathlib.Path(__file__).resolve().parents[1]
    names, more_forms = read_names(root / "data/names.txt")
    words, book = survey(raw / "wiktionary-en/slim.jsonl.gz")
    ru_uz, uz_ru = more.read_uzwik(raw / "uzwiktionary/uzwik.jsonl.gz")
    en_ru, ru_far = more.read_ruwik(raw / "wiktionary-ru/slim-ru.jsonl.gz")
    evidence = more.Evidence(more.read_wordnet(raw / "wordnet/WNdb-3.0.tar.gz", raw / "uzwordnet/uzwordnet.xml"),
                             more.read_panlex(raw / "panlex/uzn.tsv", raw / "panlex/eng-uz.tsv"), ru_uz, uz_ru, en_ru, ru_far)
    titles = wiki_names(raw, words, evidence, room)
    db = build(out, read_english(raw / "wiktionary-en/slim.jsonl.gz"), read_uzbek(raw / "wiktionary-uz/uz.jsonl"),
               load_levels(raw / "cefr/cefrj.csv", raw / "cefr/octanove.csv"),
               load_synonyms(raw / "wordnet/WNdb-3.0.tar.gz"), read_curated(root / "data/curated.tsv"), read_own_uzbek(root / "data/uz"),
               itertools.chain(read_forms(raw / "wiktionary-en/forms.tsv.gz"), more_forms), read_fixes(root / "data/fix"), names,
               evidence, own_heads(raw, ru_uz, uz_ru, ru_far, words), titles, how_usual(raw / "freq/en_full.txt"), book)
    print("fixes without a word", sorted(build.unused_fixes))
    print("entries", dict(db.execute("SELECT lang, count(*) FROM entry GROUP BY lang").fetchall()), "forms", db.execute("SELECT count(*) FROM form").fetchone()[0])
    print("English words with Uzbek, checked and not", db.execute("SELECT guess & 1, count(DISTINCT key) FROM entry WHERE lang = 'en' AND uz <> '' GROUP BY 1").fetchall())
    print("English words with Russian", db.execute("SELECT count(DISTINCT key) FROM entry WHERE lang = 'en' AND ru <> ''").fetchone()[0])
    print("spellings", db.execute("SELECT lang, count(DISTINCT key) FROM term GROUP BY lang").fetchall())
