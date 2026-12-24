import pathlib
import sqlite3
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import more
from build_dictionary import build, long_part, other_spelling, pack, read_curated, read_fixes, read_names, search, split_words, tidy, unpack, usable
from textnorm import norm


def en(word, pos="noun", **over):
    return {"word": word, "pos": pos, "ipa": {}, "senses": [{"gloss": "g", "example": None}], "translations": [], **over}


def shown(db, lang, key, pos="%"):
    """The translations that an English entry shows, in their order."""
    return [w for r in db.execute(f"SELECT {lang} FROM entry WHERE lang = 'en' AND key = ? AND pos LIKE ? ORDER BY id", (key, pos)) for w in r[0].split("\n") if w]


class Build(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.db = build(pathlib.Path(self.dir.name, "d.db"),
                        [en("bookish", "adjective"), en("bookcase"), en("book", translations=[{"lang": "ru", "word": "кни́га"}, {"lang": "ru", "word": "том"}]), en("lamp")],
                        [("chiroq", "noun", ["lamp"])],
                        {("book", "noun"): "A1", ("bookcase", "noun"): "A2"}, {("book", "noun"): ["volume"]},
                        [r for r in read_curated(ROOT / "data/curated.tsv") if r["word"] == "book"],
                        {("lamp", "noun"): ["lampa (stol usti, tungi)"], ("bookish", "adjective"): ["kitobiy"]},
                        [("Books", "book"), ("lamps", "lamp"), ("book", "book"), ("xs", "nosuch"), ("book", "bookish"), ("bookishes", "bookish")],
                        {("lamp", "noun"): {"uz": "chiroq", "ru": "лампа"}, ("bookish", "adjective"): {"uz": "=kitobsevar", "ru": ""}})

    def tearDown(self):
        self.db.close()
        self.dir.cleanup()

    def test_exact_then_prefix_by_level(self):
        got = [r[1:3] for r in search(self.db, "Book", ["en"])]
        self.assertEqual(got, [("book", "noun"), ("book", "verb"), ("bookcase", "noun"), ("bookish", "adjective")])

    def test_uzbek_and_russian_find_the_english_word(self):
        self.assertEqual(search(self.db, "kitob", ["uz"])[0][1], "book")
        self.assertEqual(search(self.db, "книга", ["ru"])[0][1], "book")
        self.assertEqual(search(self.db, "chiroq", ["uz"])[0][1], "lamp")

    def test_own_translation_first_and_not_repeated(self):
        self.assertEqual(shown(self.db, "ru", "book", "noun"), ["книга", "том"])

    def test_own_uzbek_comes_before_wiktionary(self):
        self.assertEqual(shown(self.db, "uz", "lamp"), ["chiroq", "lampa (stol usti, tungi)"])  # the correction comes before both
        self.assertEqual((shown(self.db, "uz", "bookish"), shown(self.db, "ru", "bookish")), (["kitobsevar"], []))

    def test_the_long_part_comes_back_whole(self):
        (blob, book), = self.db.execute("SELECT more, (SELECT value FROM book) FROM entry WHERE key = 'book' AND pos = 'noun'")
        got = unpack(blob, book)
        self.assertEqual((got["synonyms"], got["senses"][-1]), (["volume"], {"gloss": "g"}))
        for usual in (b"", long_part({"senses": [{"gloss": "a book"}]})):
            self.assertEqual(unpack(pack({"ipa": {}, "senses": [{"gloss": "a big book"}]}, usual), usual), {"senses": [{"gloss": "a big book"}]})
        self.assertIsNone(pack({"ipa": {}, "senses": [], "synonyms": []}, b""))

    def test_notes_and_other_alphabets_are_left_out(self):
        self.assertEqual([usable(w, l) for w, l in (("but see возбуждённый", "ru"), ("-ов", "ru"), ("T-образный", "ru"), ("اوسیملیک", "uz"), ("o\u02bbn", "uz"))], [False, False, True, False, True])
        rude, fine = ["педрила", "ёбнуть", "целка", "ебало", "дать пи\u0301зды", "мандавошка", "трахнуть"], ["мандарин", "учебный", "мудрость", "целковый", "застраховать", "психую", "себе", "хлебать", "погреб", "страхуя", "небо", "учёба", "оскорблять", "команда", "художник", "срастись"]
        self.assertEqual([w for w in rude + fine if not usable(w, "ru")], rude)
        self.assertEqual(tidy("kitob şkafi, o'n dört", "uz"), "kitob shkafi, o'n do'rt")

    def test_forms_lead_only_to_words_in_the_dictionary(self):
        self.assertEqual(self.db.execute("SELECT * FROM form").fetchall(), [("bookishes", "bookish"), ("books", "book"), ("lamps", "lamp")])

    def test_one_spelling_on_screen(self):
        self.assertEqual(tidy("do\u02bbkon", "uz"), "do'kon")
        self.assertEqual(tidy("кни\u0301га, мой, ёлка", "ru"), "книга, мой, ёлка")
        self.assertEqual(split_words("a (b, c), d,"), ["a (b, c)", "d"])

    def test_nothing_for_blank_or_wildcards(self):
        self.assertEqual(search(self.db, "  ", ["en"]), [])
        self.assertEqual(search(self.db, "%", ["en"]), [])


class Fixes(unittest.TestCase):
    def test_every_correction_is_in_its_own_alphabet(self):
        for (word, _), sides in read_fixes(ROOT / "data/fix").items():
            self.assertRegex(sides["uz"], r"^=?[a-zA-Z' ,().-]*$", word)
            self.assertRegex(sides["ru"], r"^=?[а-яёА-ЯЁ ,().-]*$", word)


class Names(unittest.TestCase):
    def test_every_name_is_complete_and_in_its_own_alphabet(self):
        names, forms = read_names(ROOT / "data/names.txt")
        self.assertGreater(len(names), 250)
        for (word, pos), n in names.items():
            self.assertIn(pos, ("noun", "verb", "adjective", "adverb", "determiner", "preposition", "conjunction", "phrase"), word)
            self.assertTrue(n["uz"] and n["ru"] and n["gloss"], word)
            self.assertRegex(", ".join(n["uz"]), r"^[a-zA-Z' ,().-]+$", word)
            self.assertRegex(", ".join(n["ru"]).replace("DVD-", ""), r"^[а-яёА-ЯЁ ,().-]+$", word)
        self.assertTrue(all(f != b for f, b in forms))

    def test_a_name_joins_the_entry_with_the_same_capitals(self):
        names = {("Turkey", "noun"): {"uz": ["Turkiya"], "ru": ["Турция"], "gloss": "a country"}, ("April", "noun"): {"uz": ["aprel"], "ru": ["апрель"], "gloss": "a month"}}
        entry = lambda word: {"word": word, "pos": "noun", "ipa": {}, "senses": [{"gloss": word, "example": None}], "translations": []}
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        db = build(pathlib.Path(folder.name) / "small.db", [entry("turkey"), entry("Turkey")], names=names)
        self.addCleanup(db.close)
        self.assertEqual(db.execute("SELECT word, uz FROM entry WHERE uz <> '' ORDER BY word").fetchall(), [("April", "aprel"), ("Turkey", "Turkiya")])
        self.assertEqual(db.execute("SELECT count(*) FROM entry WHERE key = 'turkey'").fetchone(), (2,))


class More(unittest.TestCase):
    """Words from the less sure sources."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        evidence = more.Evidence({("lamp", "noun"): ["lampa"], ("lighthouse", "noun"): ["mayoq"], ("shine", "verb"): ["porlamoq", "nur"]}, {"lighthouse": {"mayoq": 2}},
                                 {("маяк", "noun"): ["mayoq", "dengiz mayog'i"], ("лампа", "noun"): ["lampa", "chiroq"]}, {("mayoq", "noun"): ["маяк"]}, {("lighthouse", "noun"): ["маяк"]}, {})
        evidence.title_uz["Paris"], evidence.title_ru["Paris"] = "Parij", "Париж"
        self.db = build(pathlib.Path(folder.name) / "more.db", [en("lamp", translations=[{"lang": "uz", "word": "chiroq"}, {"lang": "ru", "word": "лампа"}]), en("lighthouse"), en("shine", "verb"), en("Paris")],
                        levels={("lamp", "noun"): "A1"}, evidence=evidence, heads=[("ru", "маяк", "noun", ["mayoq"], [], []), ("ru", "огрех", "noun", ["chala joy"], [], []), ("uz", "mayoq", "noun", [], ["маяк"], [])],
                        titles=[("Lake Como", "Komo ko'li", "Комо")])
        self.addCleanup(self.db.close)
        self.guess = dict(self.db.execute("SELECT key, guess FROM entry WHERE lang = 'en'"))

    def test_a_checked_translation_stays_alone_and_the_rest_only_helps_to_find_it(self):
        self.assertEqual((shown(self.db, "uz", "lamp"), self.guess["lamp"]), (["chiroq"], 0))
        self.assertEqual(search(self.db, "lampa", ["uz"])[0][1], "lamp")

    def test_an_unchecked_translation_is_marked(self):
        self.assertEqual((shown(self.db, "uz", "lighthouse")[0], shown(self.db, "ru", "lighthouse"), self.guess["lighthouse"]), ("mayoq", ["маяк"], 1))
        self.assertEqual(shown(self.db, "uz", "shine"), ["porlamoq"])  # a verb is not translated with a noun

    def test_names_and_headwords_of_all_three_languages(self):
        self.assertEqual((shown(self.db, "uz", "paris"), shown(self.db, "ru", "paris")), (["Parij"], ["Париж"]))
        self.assertEqual(search(self.db, "Комо", ["ru"])[0][1:3], ("Lake Como", "name"))
        self.assertEqual(self.db.execute("SELECT uz, en FROM entry WHERE lang = 'ru' AND word = 'маяк'").fetchone(), ("mayoq", "lighthouse"))
        self.assertEqual(search(self.db, "огрех", ["ru"])[0][1], "огрех")
        self.assertEqual([r[1] for r in search(self.db, "mayoq", ["uz"])], ["mayoq", "lighthouse", "маяк"])

    def test_spellings_that_nobody_checked_stand_apart(self):
        places = lambda key: [r[0] for r in self.db.execute("SELECT t.n FROM term t JOIN entry e ON e.id = t.entry_id WHERE t.lang = 'uz' AND t.key = ? AND e.lang = 'en'", (key,))]
        self.assertEqual((places("chiroq"), places("lampa"), places("mayoq")), ([0], [101], [100]))
        self.assertEqual([other_spelling(*x) for x in (("recognise", ["recognize"]), ("went", ["go"]), ("glasses", ["glass"]), ("lighthouse", []))], [True, True, False, False])

    def test_spelling(self):
        self.assertEqual([more.uzbek(w) for w in ("profil'", "san'at", "bog'lamoq", "qat'iy", "китоб")], ["profil", "san'at", "bog'lamoq", "qat'iy", "kitob"])
        self.assertEqual([more.fits(*w) for w in (("yozmoq", "verb"), ("yozuv", "verb"), ("barmoq", "noun"), ("yozmoq", "noun"))], [True, False, True, False])
        self.assertEqual((more.flip("Крейг, Дэниел"), more.match_title("Lamp", {"lamp"}), more.match_title("Turkey", {"turkey", "Turkey"}), more.match_title("Xyz", {"lamp"})), ("Дэниел Крейг", "lamp", "Turkey", None))


class Ready(unittest.TestCase):
    def test_lists_are_ready_and_translated(self):
        db = sqlite3.connect(ROOT / "data/wonders.db")
        self.addCleanup(db.close)
        counts = dict(db.execute("SELECT level, count(*) FROM level_word GROUP BY level"))
        self.assertEqual(counts, dict.fromkeys(("A1", "A2", "B1", "B2", "C1", "C2"), 300))
        self.assertEqual(db.execute("SELECT count(*) FROM level_word WHERE uz = '[]' AND ru = '[]'").fetchone(), (0,))
        self.assertGreater(db.execute("SELECT count(*) FROM near").fetchone()[0], 10_000)

    def test_more_than_a_hundred_thousand_words_in_every_language(self):
        db = sqlite3.connect(ROOT / "data/wonders.db")
        self.addCleanup(db.close)
        for lang in ("uz", "ru"):
            self.assertGreater(db.execute(f"SELECT count(DISTINCT key) FROM entry WHERE lang = 'en' AND {lang} <> ''").fetchone()[0], 200_000, lang)
            self.assertGreater(db.execute("SELECT count(DISTINCT key) FROM term WHERE lang = ?", (lang,)).fetchone()[0], 200_000, lang)


class Curated(unittest.TestCase):
    def test_every_row_is_complete_and_unique(self):
        rows = read_curated(ROOT / "data/curated.tsv")
        for r in rows:
            self.assertTrue(all((v or "").strip() for v in r.values()), r["word"])
            self.assertNotIn(None, r, r["word"])
        keys = [(norm(r["word"]), r["pos"]) for r in rows]
        self.assertEqual(len(keys), len(set(keys)))


if __name__ == "__main__":
    unittest.main()
