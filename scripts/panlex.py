"""Keeps the lines of a PanLex language file (standard input) whose meaning also has an Uzbek word: python -I scripts/panlex.py uzn.tsv < eng.tsv > eng-uz.tsv"""
import sys

with open(sys.argv[1], encoding="utf-8") as f:
    wanted = {line.rstrip("\n").split("\t")[4].encode() for line in f}
out = sys.stdout.buffer
for line in sys.stdin.buffer:
    cells = line.rstrip(b"\r\n").split(b"\t")
    if len(cells) > 5 and cells[4] in wanted:
        out.write(cells[4] + b"\t" + cells[5] + b"\t" + cells[2] + b"\n")
