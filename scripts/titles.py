"""Article titles that one Wikipedia shares with others (page and langlinks tables of dumps.wikimedia.org):
python -I scripts/titles.py page.sql.gz langlinks.sql.gz en,ru > titles.tsv   (own title, the titles asked for, number of other languages)"""
import array
import gzip
import re
import sys

PAGE = re.compile(r"\((\d+),0,'((?:[^'\\]|\\.)*)',(\d)")


def plain(text):
    return re.sub(r"\\(.)", r"\1", text).replace("_", " ")


def rows(path, pattern):
    with gzip.open(path, "rt", encoding="utf-8", errors="replace") as f:
        for line in f:
            if line.startswith(("INSERT", "(")):
                yield from pattern.findall(line)


def main(pages, links, langs):
    langs = langs.split(",")
    # Two plain tables instead of a dictionary of dictionaries: the Russian Wikipedia has two million articles.
    count, found = array.array("H", bytes(2 * 20_000_000)), [{} for _ in langs]
    for page, lang, title in rows(links, re.compile(r"\((\d+),'([^']*)','((?:[^'\\]|\\.)*)'\)")):
        page = int(page)
        count[page] += 1
        if lang in langs and title:
            found[langs.index(lang)][page] = title
    out = open(sys.stdout.fileno(), "w", encoding="utf-8", newline="\n")
    for page, title, redirect in rows(pages, PAGE):
        page = int(page)
        far = [f.get(page, "") for f in found]
        if redirect == "0" and any(far):
            out.write("\t".join([plain(title), *map(plain, far), str(count[page])]) + "\n")


main(*sys.argv[1:])
