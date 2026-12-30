"""Compare two extraction rules on the December Flight Time Bench answers.

In a checkout of https://github.com/zsxkib/flight-time-bench at
b037aad204a3e7a23ea98c8c95e67b7263ae94f9, save this file alongside bench.py
and run python3 compare.py. No model calls or network access are needed.
"""
from collections import Counter
from hashlib import sha256
import re

from bench import ARCHIVE, cases, grade, reported_minutes


def alternatives(answer):
    """First or last bold span with a parseable duration. Keep the original fallback."""
    text = re.sub(r"\[[^\]]*\]\([^)]*\)", "", answer)
    parsed = [reported_minutes(chunk) for chunk in re.findall(r"\*\*(.+?)\*\*", text, re.S)]
    values = [n for n in parsed if n is not None]
    if values:
        return values[0], values[-1]
    value = reported_minutes(answer)
    return value, value


def compare():
    if sha256(ARCHIVE.read_bytes()).hexdigest() != "74449f1275c17bf282b5a200d7f6722dde88e8e9842692cc7245dd20c0fb0a59":
        raise ValueError("Use the answers.jsonl from the commit in this script's docstring")
    rows, _ = grade(ARCHIVE, cases(), archived=True)
    counts = Counter()
    original, alternate = 0, 0
    changes = {}
    for i, row in enumerate(rows, 1):
        first, last = alternatives(row["answer"])
        assert first == row["reported"]
        a, b = first == row["expected"], last == row["expected"]
        original += a
        alternate += b
        if first != last:
            counts[a, b] += 1
            changes[i] = last
    print(f"{len(rows)} replies, {original} correct with first, {alternate} with last")
    print(f"{len(changes)} changes, {counts[True, False]} lost, {counts[False, True]} gained,"
          f" {counts[False, False]} wrong both ways")
    return changes


if __name__ == "__main__":
    compare()
