"""Collects "went -> go", "children -> child" pairs from the raw English Wiktionary (run once, about two minutes)."""
import gzip
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sources import form_pairs


def scan(source):
    with gzip.open(source, "rb") as f:
        for line in f:
            if b'"form_of"' in line or b'"alt_of"' in line:  # skips parsing the long entries that have neither
                yield from form_pairs(json.loads(line))


if __name__ == "__main__":
    source, out = sys.argv[1], pathlib.Path(sys.argv[2])
    pairs, part = sorted(set(scan(source))), out.with_suffix(".part")
    with gzip.open(part, "wt", encoding="utf-8", newline="\n") as f:
        f.writelines(f"{form}\t{base}\n" for form, base in pairs)
    part.replace(out)
    print("forms kept", len(pairs))
