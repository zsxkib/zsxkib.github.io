"""Reproduce the comparison table with Python 3.9+ and the standard library.

    python3 compare.py table-8-1.csv > comparisons.csv

Input: Sakib Ahamed, University of Edinburgh MInf report, Table 8.1.
https://project-archive.inf.ed.ac.uk/ug4/20223047/ug4_proj.pdf#page=50
No fitting, randomness or new inference. Scores are in integer thousandths.
"""
import csv
import re
import sys
from pathlib import Path

TESTS = ("CDFv2", "DF", "F2F", "NT", "FSHFT", "FS")
UNITS = ("video", "image")
FRAMES = ("random", "average")
SETTINGS = {
    (m, dataset, "na")
    for m in ("Meso4", "MesoInception")
    for dataset in ("DF*", "F2F*")
} | {
    (m, "CDFv2", f)
    for m in ("ViT", "OC-FakeDect1")
    for f in FRAMES
} | {("OC-FakeDect1", "DFDB", "na")}


def read_rows(path):
    cells, ids = {}, set()
    with path.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            model = (row["model"], row["training_set"], row["training_frames"])
            key = (row["test_set"], row["evaluation"], row["test_frames"], model)
            idx = int(row["experiment"])
            if key in cells or idx in ids:
                raise ValueError(f"Repeated cell or experiment {idx}")
            if not re.fullmatch(r"(?:0[.][0-9]{3}|1[.]000)", row["auc"]):
                raise ValueError(f"Unexpected AUC in row {idx}")
            cells[key] = (int(row["auc"].replace(".", "")), idx)
            ids.add(idx)
    expected = {(t, u, f, m) for t in TESTS for u in UNITS for f in FRAMES for m in SETTINGS}
    expected.update(("DFDB", "image", "na", m) for m in SETTINGS)
    if ids != set(range(1, 226)) or set(cells) != expected:
        raise ValueError("Expected Table 8.1 with 216 video-source and nine still-image results.")
    return cells


def compare(cells, test, unit, exclude_same):
    models = sorted(m for m in SETTINGS if not exclude_same or m[1].rstrip("*") != test)
    values = {m: [cells[test, unit, f, m] for f in FRAMES] for m in models}
    peaks = [max(pair[j][0] for pair in values.values()) for j in range(2)]
    # Keep every tied winner. Never decide a tie by the order of rows in the CSV.
    leaders = [[m for m in models if values[m][j][0] == peaks[j]] for j in range(2)]
    # Smallest margin such that one fixed configuration fits both near-best sets.
    worst = {m: max(peaks[j] - values[m][j][0] for j in range(2)) for m in models}
    gap = min(worst.values())
    choices = [m for m in models if worst[m] == gap]

    def labels(group):
        return " | ".join("/".join(m) for m in group)

    def row_ids(group, j):
        return " | ".join(str(values[m][j][1]) for m in group)

    return {
        "scope": "different_labels" if exclude_same else "all",
        "test": test, "unit": unit, "candidates": len(models),
        "random_leaders": labels(leaders[0]), "random_rows": row_ids(leaders[0], 0),
        "averaged_leaders": labels(leaders[1]), "averaged_rows": row_ids(leaders[1], 1),
        "minimax_choices": labels(choices),
        "choice_random_rows": row_ids(choices, 0), "choice_averaged_rows": row_ids(choices, 1),
        "required_margin": f"{gap / 1000:.3f}",
    }


def results(path):
    cells = read_rows(path)
    return [compare(cells, t, u, ex) for ex in (False, True) for t in TESTS for u in UNITS]


if __name__ == "__main__":
    rows = results(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "table-8-1.csv")
    writer = csv.DictWriter(sys.stdout, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
