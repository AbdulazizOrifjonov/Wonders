import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
from textnorm import norm, query_langs, uz_to_latin


class Norm(unittest.TestCase):
    def test_every_apostrophe_is_the_same(self):
        for mark in "'\u2019\u2018\u02bb\u02bc`\u00b4":
            self.assertEqual(norm(f"O{mark}qituvchi"), "o'qituvchi")

    def test_russian_stress_and_yo(self):
        self.assertEqual(norm("кни\u0301га"), "книга")
        self.assertEqual(norm("Ёлка"), "елка")

    def test_short_i_survives(self):
        self.assertEqual(norm("йод"), "йод")

    def test_spaces_and_empty(self):
        self.assertEqual(norm("  give \t up "), "give up")
        self.assertEqual(norm("   "), "")


class Langs(unittest.TestCase):
    def test_detection(self):
        self.assertEqual(query_langs("book"), ["en", "uz"])
        self.assertEqual(query_langs("книга"), ["ru", "uz"])
        self.assertEqual(query_langs("Ўқитувчи"), ["uz"])


class Latin(unittest.TestCase):
    def test_words(self):
        for cyr, lat in {"китоб": "kitob", "ўқитувчи": "o'qituvchi", "ер": "yer", "келмоқ": "kelmoq",
                         "поезд": "poyezd", "шаҳар": "shahar", "ғоя": "g'oya", "kitob": "kitob"}.items():
            self.assertEqual(uz_to_latin(cyr), lat)


if __name__ == "__main__":
    unittest.main()
