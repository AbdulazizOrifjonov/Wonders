"""Shrinks the raw English Wiktionary once, so that every later dictionary build takes a minute, not twenty."""
import gzip
import json
import multiprocessing as mp
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sources import slim_entry

CHUNK, WORKERS = 1500, 3


def shrink(lines):
    kept = (slim_entry(json.loads(line)) for line in lines)
    return "".join(json.dumps(e, ensure_ascii=False) + "\n" for e in kept if e)


def chunks(path, room):
    with gzip.open(path, "rb") as f:
        batch = []
        for line in f:
            batch.append(line)
            if len(batch) == CHUNK:
                room.acquire()  # keeps only a few batches in memory
                yield batch
                batch = []
        room.acquire()
        yield batch


if __name__ == "__main__":
    source, out = sys.argv[1], pathlib.Path(sys.argv[2])
    part, room, total = out.with_suffix(".part"), mp.Semaphore(WORKERS * 2), 0
    with mp.Pool(WORKERS) as pool, gzip.open(part, "wt", encoding="utf-8", compresslevel=3) as f:
        for text in pool.imap(shrink, chunks(source, room)):
            f.write(text)
            total += text.count("\n")
            room.release()
    part.replace(out)  # a half-written file never looks finished
    print("entries kept", total)
