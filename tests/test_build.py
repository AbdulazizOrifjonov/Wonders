import pathlib
import sqlite3
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_dictionary import build, read_curated, read_fixes, read_names, search, split_words, tidy, usable
from textnorm import norm


def en(word, pos="noun", **over):
    return {"word": word, "pos": pos, "ipa": {}, "senses": [{"gloss": "g", "example": None}], "translations": [], **over}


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
        got = [(r[2], r[3]) for r in search(self.db, "Book", ["en"])]
        self.assertEqual(got, [("book", "noun"), ("book", "verb"), ("bookcase", "noun"), ("bookish", "adjective")])

    def test_uzbek_and_russian_find_the_english_word(self):
        self.assertEqual(search(self.db, "kitob", ["uz"])[0][2], "book")
        self.assertEqual(search(self.db, "книга", ["ru"])[0][2], "book")
        self.assertEqual(search(self.db, "chiroq", ["uz"])[0][2], "lamp")

    def test_own_translation_first_and_not_repeated(self):
        rows = self.db.execute("SELECT t.word FROM term t JOIN entry e ON e.id=t.entry_id WHERE t.lang='ru' AND e.key='book' AND e.pos='noun' ORDER BY n").fetchall()
        self.assertEqual([r[0] for r in rows], ["книга", "том"])

    def test_own_uzbek_comes_before_wiktionary(self):
        rows = self.db.execute("SELECT t.word FROM term t JOIN entry e ON e.id=t.entry_id WHERE t.lang='uz' AND e.key='lamp' ORDER BY n").fetchall()
        self.assertEqual([r[0] for r in rows], ["chiroq", "lampa (stol usti, tungi)"])  # the correction comes before both
        rows = self.db.execute("SELECT t.lang, t.word FROM term t JOIN entry e ON e.id=t.entry_id WHERE t.lang<>'en' AND e.key='bookish'").fetchall()
        self.assertEqual(rows, [("uz", "kitobsevar")])

    def test_notes_and_other_alphabets_are_left_out(self):
        self.assertEqual([usable(w, l) for w, l in (("but see возбуждённый", "ru"), ("-ов", "ru"), ("T-образный", "ru"), ("اوسیملیک", "uz"), ("o\u02bbn", "uz"))], [False, False, True, False, True])
        rude, fine = ["ебало", "дать пи\u0301зды", "мандавошка", "трахнуть"], ["мандарин", "застраховать", "психую", "себе", "хлебать", "погреб", "страхуя", "небо", "учёба", "оскорблять", "команда", "художник", "срастись"]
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
        self.assertEqual(db.execute("SELECT e.word, t.word FROM term t JOIN entry e ON e.id = t.entry_id WHERE t.lang = 'uz' ORDER BY e.word").fetchall(), [("April", "aprel"), ("Turkey", "Turkiya")])
        self.assertEqual(db.execute("SELECT count(*) FROM entry WHERE key = 'turkey'").fetchone(), (2,))


class Ready(unittest.TestCase):
    def test_lists_are_ready_and_translated(self):
        db = sqlite3.connect(ROOT / "data/wonders.db")
        self.addCleanup(db.close)
        counts = dict(db.execute("SELECT level, count(*) FROM level_word GROUP BY level"))
        self.assertEqual(counts, dict.fromkeys(("A1", "A2", "B1", "B2", "C1", "C2"), 300))
        self.assertEqual(db.execute("SELECT count(*) FROM level_word WHERE uz = '[]' AND ru = '[]'").fetchone(), (0,))
        self.assertGreater(db.execute("SELECT count(*) FROM near").fetchone()[0], 10_000)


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
