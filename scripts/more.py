"""More translations for the dictionary, from open sources that are not all equally sure: UzWordNet, PanLex, the Uzbek and the
Russian Wiktionary, article titles of Wikipedia. Every reader below gives plain pairs; `Evidence` weighs them against each other."""
import collections
import gzip
import json
import re
import tarfile

from textnorm import norm, uz_to_latin

_CYR = re.compile(r"[\u0400-\u04ff]")
_WN_POS = {"n": "noun", "v": "verb", "a": "adjective", "s": "adjective", "r": "adverb"}
_NOTHING = re.compile(r"фамили|^вариант |^форма |^сокращ|^см\.? |устаревш|^личное имя|^женское имя|^мужское имя|^имя |\bназвани[ея]\b|значени[ея] |^то же")


def uzbek(word):
    """Latin letters and one apostrophe; the notes and split words of scanned dictionaries are taken off."""
    if _CYR.search(word):
        capital = word[:1].isupper()
        word = uz_to_latin(word)
        word = word[:1].upper() + word[1:] if capital else word
    word = re.sub("[\u02bb\u02bc\u2018\u2019`\u00b4]", "'", word)
    word = re.sub(r"^(?:i|ili|i t\. ?[dp]\.?)\s{2,}", "", word)
    word = re.sub(r"\([^)]*\)", " ", word)
    word = re.sub(r"(?<=[b-df-fh-hj-np-tv-z])'(?![aeiouh])", "", word)  # a Russian soft sign that was kept: "profil'", "pul'verizatsiya"; "san'at", "Is'hoq" stay
    return re.sub(r"\s+", " ", word).strip(" .,;:*=-")


def join_split(word, known):
    """"sterillamo q" and "tozala moq" were torn apart when the printed page was read by a machine."""
    parts = word.split(" ")
    i = 0
    while i + 1 < len(parts):
        whole = parts[i] + parts[i + 1]
        if whole in known and (parts[i] not in known or parts[i + 1] not in known or parts[i + 1] == "moq"):
            parts[i:i + 2] = [whole]
        else:
            i += 1
    return " ".join(parts)


def rows(path):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            yield json.loads(line)


def read_uzwik(path):
    """Two dictionaries: {(russian word, pos): [uzbek]} and {(uzbek word, pos): [russian]}. A pointer ("see ...") is followed."""
    raw = {"ru": {}, "uz": {}}
    for lang, word, pos, found, see in rows(path):
        word = uzbek(word) if lang == "uz" else word
        raw[lang].setdefault(word, [pos, [], see])[1].extend(found)
    known = set(raw["uz"])
    for pos, found, _ in raw["ru"].values():
        known.update(w for f in found for w in uzbek(f).split() if len(w) > 3)
    counts = collections.Counter(w for _, found, _ in raw["ru"].values() for f in found for w in uzbek(f).split())
    known = {w for w in known if w in raw["uz"] or counts[w] > 2}
    out = {}
    for lang, words in raw.items():
        side = out[lang] = {}
        by_key = {norm(w): w for w in words}
        for word, (pos, found, see) in words.items():
            hops = 0
            while not found and see and hops < 3:
                next_word = by_key.get(norm(uzbek(see) if lang == "uz" else see))
                if not next_word or next_word == word:
                    break
                _, found, see = words[next_word]
                hops += 1
            if lang == "ru":
                found = [join_split(uzbek(f), known) for f in found]
            found = list(dict.fromkeys(f for f in found if 0 < len(f.split()) <= 6))
            if found:
                side[word, pos] = found
    return out["ru"], out["uz"]


def read_ruwik(path):
    """{(english, pos): [russian]}, {(russian, pos): {"en": [...], "uz": [...]}}"""
    en, ru = {}, {}
    for lang, word, pos, found in rows(path):
        if lang == "ru":
            into = ru.setdefault((word, pos), {"en": [], "uz": []})
            for side in into:
                into[side] += [uzbek(w) if side == "uz" else w for w in found[side]]
            continue
        words = []
        for gloss in found:
            if _NOTHING.search(gloss):
                continue
            for part in re.split(r"[,;]", re.sub(r"\([^)]*\)", " ", gloss)):
                part = re.sub(r"\s+", " ", part).strip(" .")
                if part and len(part.split()) <= 4 and re.fullmatch(r"[А-Яа-яЁё «»-]+", part):
                    words.append(part)
        if words:
            en.setdefault((word, pos), []).extend(words)
    return en, ru


def read_wordnet(princeton, uz):
    """{(english, pos): [uzbek]}: the most usual meaning of the English word first."""
    lemmas, order = {}, {}
    with tarfile.open(princeton) as tar:
        for member in tar.getmembers():
            name = member.name.split("/")[-1]
            if not name.startswith(("data.", "index.")) or name == "index.sense":
                continue
            for line in tar.extractfile(member).read().decode("latin-1").splitlines():
                if line.startswith("  "):
                    continue
                p = line.split()
                if name.startswith("data."):
                    lemmas[int(p[0]), _WN_POS[p[2]]] = [p[4 + 2 * i].replace("_", " ").split("(")[0] for i in range(int(p[3], 16))]
                else:
                    offsets = p[-int(p[2]):]
                    for n, offset in enumerate(offsets):
                        order[p[0].replace("_", " "), int(offset), _WN_POS[p[1]]] = n
    text = open(uz, encoding="utf-8").read()
    words = {}
    for word, body in re.findall(r'<LexicalEntry id="[^"]*">\s*<Lemma writtenForm="([^"]*)"[^>]*/>(.*?)</LexicalEntry>', text, re.S):
        word = uzbek(word.replace("&apos;", "'").replace("&quot;", ""))
        for offset, pos in re.findall(r'synset="uzwordnet-(\d+)-(\w)"', body):
            if word and word not in words.setdefault((int(offset), _WN_POS[pos]), []):
                words[int(offset), _WN_POS[pos]].append(word)
    found = {}
    for (offset, pos), uzbeks in words.items():
        for lemma in lemmas.get((offset, pos), []):
            n = order.get((lemma.lower(), offset, pos), 99)
            found.setdefault((lemma, pos), []).append((n, offset, uzbeks))
    return {k: list(dict.fromkeys(w for _, _, ws in sorted(v) for w in ws)) for k, v in found.items()}


def read_panlex(uz, other):
    """{english or russian word: {uzbek: number of dictionaries that say so}}"""
    mine = collections.defaultdict(set)
    with open(uz, encoding="utf-8") as f:
        next(f)
        for line in f:
            c = line.rstrip("\n").split("\t")
            if c[5] != "uzn-002":
                mine[c[4]].add(uzbek(c[2]))
    found = collections.defaultdict(collections.Counter)
    with open(other, encoding="utf-8") as f:
        for line in f:
            c = line.rstrip("\n").split("\t")
            if c[0] in mine and c[1] in ("eng-000", "eng-005", "rus-000") and re.fullmatch(r"[A-Za-zА-Яа-яЁё\u0301' -]+", c[2]) and len(mine[c[0]]) < 9:
                for word in mine[c[0]]:
                    if word:
                        found[re.sub("\u0301", "", c[2])][word] += 1
    return found


def read_titles(path, columns):
    """Article titles without those that need a note in brackets: (titles..., number of languages)"""
    with open(path, encoding="utf-8") as f:
        for line in f:
            c = line.rstrip("\n").split("\t")
            if len(c) == columns + 1 and "(" not in line and "/" not in line:
                yield *c[:-1], int(c[-1])


_NAME_NOTE = re.compile(r" \((?:(?:male |female )?given name|first name|name|surname|disambiguation|имя|женское имя|мужское имя|фамилия|значения|ism|ismi|familiya|maʼnolari)\)$")


def read_first_names(path, columns):
    """"Simon (given name)" and "Alex (disambiguation)": titles whose note only says that they are names."""
    with open(path, encoding="utf-8") as f:
        for line in f:
            if "(" in line:
                c = line.rstrip("\n").split("\t")
                bare = [_NAME_NOTE.sub("", x) for x in c[:-1]]
                if len(c) == columns + 1 and bare != c[:-1] and all(re.fullmatch(r"[^\W\d_]+(?:[-'‘’ʻʼ][^\W\d_]+)*|", x) for x in bare):
                    yield *bare, int(c[-1])


# Nouns that end like a verb in the dictionary form.
_NOT_VERBS = {"barmoq", "qarmoq", "tarmoq", "chaqmoq", "tomoq", "to'qmoq", "quymoq", "irmoq", "yormoq", "tirmoq", "ermoq", "qaymoq", "ilmoq", "o'rmoq", "cho'qmoq", "oyoq-barmoq"}


def fits(word, pos):
    """An Uzbek verb of a dictionary ends in -moq, other words do not."""
    verb = word.lower().endswith("moq") and word.lower().split(" ")[-1] not in _NOT_VERBS
    return verb if pos == "verb" else not verb or pos in ("phrase", "")


def clean_uz(word):
    return re.fullmatch(r"[A-Za-z' -]{2,60}", word) and not word.isupper() and not re.search(r"w|c(?!h)|'{2}|\b[b-np-tv-z]\b", word, re.I) and len(word.split()) <= 5


class Evidence:
    """What the sources say about an English word. `uz()` gives the Uzbek words in the order of how well they are supported."""

    def __init__(self, wordnet, panlex, ru_uz, uz_ru, en_ru, ru_far):
        self.wordnet, self.panlex, self.en_ru = wordnet, panlex, en_ru
        self.title_uz, self.title_ru = {}, {}
        self.ru_uz = {}
        for (word, pos), found in ru_uz.items():
            self.ru_uz.setdefault(norm(word), []).append((pos, found))
        self.beside = {}  # an Uzbek word and the Russian words of its own article
        for (word, _), found in uz_ru.items():
            self.beside.setdefault(norm(word), set()).update(map(norm, found))
        self.ru_words, self.direct = {}, {}
        for (word, pos), far in ru_far.items():
            for english in far["en"]:
                self.ru_words.setdefault((english, pos), []).append(word)
                for uzbek_word in far["uz"]:
                    self.direct.setdefault((english, pos), []).append(uzbek_word)

    def ru(self, word, pos):
        """Russian words written by people: the article of the English word first."""
        own = self.en_ru.get((word, pos)) or (self.en_ru.get((word, "phrase"), []) if " " in word else [])  # the Russian Wiktionary calls "artificial intelligence" a phrase
        return own + self.ru_words.get((word, pos), [])

    def uz(self, word, pos, russian):
        score, shown = collections.Counter(), {}

        def say(found, weight):
            found = re.sub(r"^(?:juda|biror) (?=\S+ \S)", "", found)
            if not clean_uz(found) or not fits(found, pos):
                return
            words = len(found.split())
            key = norm(found)
            shown.setdefault(key, found)
            score[key] += weight * (1 if words < 3 else .85 if words == 3 else .65)

        near = {norm(r) for r in russian[:8]}
        for i, r in enumerate(dict.fromkeys(map(norm, russian[:8]))):
            for other, found in self.ru_uz.get(r, []):
                if pos and other and other != pos and {other, pos} <= {"noun", "verb", "adjective", "adverb"}:
                    continue
                for n, w in enumerate(found[:5]):
                    say(w, (1 if i == 0 else .7 if i < 3 else .4) / (1 + .4 * n))
        for w in list(score):
            if near & self.beside.get(w, set()):
                score[w] += .5
        for n, w in enumerate(self.wordnet.get((word, pos), [])[:6]):
            say(w, .9 / (1 + .2 * n))
        for n, w in enumerate(self.direct.get((word, pos), [])[:4]):
            say(w, 1.4 / (1 + .3 * n))
        for w, times in self.panlex.get(word, {}).items():
            say(w, .6 * min(times, 3))
        if pos == "noun" and word in self.title_uz:
            say(self.title_uz[word], 1.5)
        if len(word) < 2:  # letters of the alphabet
            return [], set()
        best = sorted(score.items(), key=lambda x: -x[1])[:5]
        return [shown[k] for k, s in best if s >= .35 * best[0][1]], {k for k, s in score.items() if s >= 1.2}


def flip(name):
    """"Крейг, Дэниел" is how the Russian Wikipedia writes Daniel Craig."""
    return re.sub(r"^([^,(]+), ([^,(]+)$", r"\2 \1", name)


def small(title):
    return title[:1].lower() + title[1:]


def match_title(title, words):
    """The dictionary's own spelling of an article title: names keep the capital letter."""
    return title if title in words else small(title) if small(title) in words else None
