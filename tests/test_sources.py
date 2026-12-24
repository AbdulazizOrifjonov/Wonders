import io
import pathlib
import sys
import tarfile
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
from sources import form_pairs, load_levels, load_synonyms, slim_entry


def entry(**over):
    base = {"word": "lamp", "lang_code": "en", "pos": "noun", "senses": [{"glosses": ["A device that gives light."]}]}
    return {**base, **over}


class Levels(unittest.TestCase):
    def test_easiest_level_wins_and_variants_split(self):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d, "a.csv")
            p.write_text("headword,pos,CEFR\nlamp,noun,B1\nlamp,noun,A2\ngray/grey,adjective,A1\nodd,noun,\n", encoding="utf-8")
            self.assertEqual(load_levels(p), {("lamp", "noun"): "A2", ("gray", "adjective"): "A1", ("grey", "adjective"): "A1"})


class Synonyms(unittest.TestCase):
    def test_order_and_self_excluded(self):
        files = {f"dict/{k}.{p}": "  licence\n" for k in ("data", "index") for p in ("noun", "verb", "adj", "adv")}
        files["dict/data.adj"] += "00000010 00 a 02 big 0 large 0 000 | gloss\n00000020 00 a 02 big 1 grown_up 0 000 | gloss\n"
        files["dict/index.adj"] += "big a 2 0 2 1 00000010 00000020  \n"
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d, "wn.tar.gz")
            with tarfile.open(p, "w:gz") as tar:
                for name, text in files.items():
                    info = tarfile.TarInfo(name)
                    info.size = len(text.encode())
                    tar.addfile(info, io.BytesIO(text.encode()))
            self.assertEqual(load_synonyms(p), {("big", "adjective"): ["large", "grown up"]})


class Slim(unittest.TestCase):
    def test_book_quotations_are_left_out(self):
        got = slim_entry(entry(senses=[{"glosses": ["x"], "examples": [
            {"type": "quotation", "text": "From a novel", "ref": "1999, Someone"}, {"type": "example", "text": "Turn on the lamp."}]}]))
        self.assertEqual(got["senses"], [{"gloss": "x", "example": "Turn on the lamp."}])

    def test_translations_deduplicated_and_uzbek_in_latin(self):
        got = slim_entry(entry(translations=[{"code": "ru", "word": "ла́мпа"}, {"code": "ru", "word": "лампа"},
                                             {"code": "uz", "word": "чироқ"}, {"code": "de", "word": "Lampe"}]))
        self.assertEqual([(t["lang"], t["word"]) for t in got["translations"]], [("ru", "ла́мпа"), ("uz", "chiroq")])

    def test_unusable_entries(self):
        self.assertIsNone(slim_entry(entry(lang_code="fr")))
        self.assertIsNone(slim_entry(entry(pos="symbol")))
        self.assertIsNone(slim_entry(entry(senses=[{"glosses": ["plural of lamp"], "form_of": [{"word": "lamp"}]}])))
        self.assertIsNone(slim_entry(entry(senses=[{"glosses": ["old"], "tags": ["obsolete"]}])))

    def test_accents(self):
        got = slim_entry(entry(sounds=[{"ipa": "/a/", "tags": ["UK"]}, {"ipa": "/b/", "tags": ["General-American"]}]))
        self.assertEqual((got["ipa"]["uk"], got["ipa"]["us"]), ("/a/", "/b/"))


class Forms(unittest.TestCase):
    def pairs(self, word, *senses, **over):
        return list(form_pairs({"lang_code": "en", "pos": "verb", "word": word, "senses": list(senses), **over}))

    def test_forms_and_other_spellings_but_not_short_or_old_ones(self):
        self.assertEqual(self.pairs("went", {"form_of": [{"word": "go"}], "tags": ["past"]}), [("went", "go")])
        self.assertEqual(self.pairs("color", {"alt_of": [{"word": "colour"}], "tags": ["US"]}), [("color", "colour")])
        self.assertEqual(self.pairs("goeth", {"form_of": [{"word": "go"}], "tags": ["archaic"]}), [])
        self.assertEqual(self.pairs("govt", {"alt_of": [{"word": "government"}], "tags": ["abbreviation"]}), [])
        self.assertEqual(self.pairs("book", {"form_of": [{"word": "bake"}], "tags": ["UK", "dialectal", "past"]}), [])
        self.assertEqual(self.pairs("cheer", {"alt_of": [{"word": "chair"}], "tags": ["pronunciation-spelling"]}), [])
        self.assertEqual(self.pairs("went", {"form_of": [{"word": "go"}]}, lang_code="nl"), [])


if __name__ == "__main__":
    unittest.main()
