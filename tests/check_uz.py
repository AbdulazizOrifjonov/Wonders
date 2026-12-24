"""Finds gaps, repeats and odd spellings in data/uz. Usage: python -I tests/check_uz.py A1 A2 ..."""
import pathlib, re, sqlite3, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from textnorm import norm
db = sqlite3.connect(f"file:{(ROOT / 'data/wonders.db').as_posix()}?mode=ro", uri=True)
bad = 0
for level in sys.argv[1:]:
    have, pos = {}, None
    for line in (ROOT / f"data/uz/{level.lower()}.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("["):
            pos = line.strip("[]"); continue
        for cell in line.split(" | "):
            word, sep, uz = cell.partition(": ")
            if not (sep and uz.strip()) or (norm(word), pos) in have or not re.fullmatch(r"[A-Za-z0-9'\-,. ()]+", uz):
                print(level, "check:", cell, pos); bad += 1
            if pos == "verb" and not re.search(r"moq|maslik", uz): print(level, "not a verb form:", cell); bad += 1
            have[norm(word), pos] = uz
    known = set(db.execute("SELECT key, pos FROM entry WHERE level=?", (level,)))
    curated = {tuple(l.split("\t")[:2]) for l in (ROOT / "data/curated.tsv").read_text(encoding="utf-8").splitlines()}
    need = set(db.execute("SELECT key, pos FROM entry e WHERE level=? AND NOT EXISTS (SELECT 1 FROM term t WHERE t.entry_id=e.id AND t.lang='uz')", (level,))) - curated
    print(level, "written", len(have), "| missing", sorted(need - set(have)), "| unknown", sorted(set(have) - known)); bad += len(set(have) - known)
sys.exit(bool(bad))
