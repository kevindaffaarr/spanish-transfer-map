#!/usr/bin/env python3
"""Merge part1/2/3 topic extractions into one curriculum.json.

Topics sharing an id are merged into a single topic (layers concatenated),
which is how one idea accumulates across episodes instead of fragmenting.
"""
import json, sys, unicodedata, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "curriculum.json"

VALID_BRANCHES = {
    "sound", "cognates", "nouns", "pronouns", "verbs-present", "verbs-past",
    "verbs-future", "verbs-perfect", "ser-estar", "structure", "expressions",
}

def slug(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def main():
    lessons = json.loads((DATA / "lessons.json").read_text())
    merged, order, problems = {}, [], []

    for name in ("part1.json",):
        p = DATA / name
        if not p.exists():
            problems.append(f"MISSING {name}")
            continue
        for t in json.loads(p.read_text())["topics"]:
            tid = t.get("id") or slug(t["title"])
            if t.get("branch") not in VALID_BRANCHES:
                problems.append(f"{name}:{tid} bad branch {t.get('branch')!r}")
                continue
            if tid not in merged:
                merged[tid] = {
                    "id": tid, "branch": t["branch"],
                    "parent": t.get("parent") or None,
                    "title": t["title"].strip(),
                    "gist": t["gist"].strip(),
                    "layers": [], "vocab": [],
                }
                order.append(tid)
            m = merged[tid]
            m["parent"] = m["parent"] or (t.get("parent") or None)
            for l in t.get("layers", []):
                ep = int(l["episode"])
                if not 1 <= ep <= len(lessons):
                    problems.append(f"{tid}: episode {ep} out of range")
                    continue
                if any(x["episode"] == ep and x["heading"] == l["heading"] for x in m["layers"]):
                    continue
                layer = {
                    "episode": ep,
                    "heading": l["heading"].strip(),
                    "text": " ".join(l["text"].split()),
                    "examples": [" ".join(str(e).split()) for e in (l.get("examples") or [])][:5],
                }
                if "trick" in l:
                    if isinstance(l["trick"], str) and l["trick"].strip():
                        layer["trick"] = " ".join(l["trick"].split())
                    else:
                        problems.append(f"{tid}@{ep}: trick must be a non-empty string")
                if "table" in l:
                    tb = l["table"]
                    cols = tb.get("cols") if isinstance(tb, dict) else None
                    rows = tb.get("rows") if isinstance(tb, dict) else None
                    if (isinstance(cols, list) and cols and all(isinstance(c, str) for c in cols)
                            and isinstance(rows, list) and rows
                            and all(isinstance(r, list) and len(r) == len(cols)
                                    and all(isinstance(c, str) for c in r) for r in rows)):
                        layer["table"] = {"cols": cols, "rows": rows}
                    else:
                        problems.append(f"{tid}@{ep}: table needs string cols and rows of len(cols)")
                m["layers"].append(layer)
            for v in t.get("vocab", []):
                v = " ".join(str(v).split())
                if v and v not in m["vocab"]:
                    m["vocab"].append(v)

    topics = []
    for tid in order:
        t = merged[tid]
        if not t["layers"]:
            problems.append(f"{tid}: no layers, dropped")
            continue
        t["layers"].sort(key=lambda l: l["episode"])
        t["vocab"] = t["vocab"][:12]
        topics.append(t)

    ids = {t["id"] for t in topics}
    for t in topics:
        if t["parent"] and t["parent"] not in ids:
            problems.append(f"{t['id']}: parent {t['parent']} missing -> promoted to root")
            t["parent"] = None
        if t["parent"] == t["id"]:
            t["parent"] = None

    OUT.write_text(json.dumps({"lessons": lessons, "topics": topics},
                              ensure_ascii=False, indent=1))

    # the cheatsheet is loaded as-is by the app; just check its tables are rectangular
    cheat = json.loads((DATA / "cheatsheet.json").read_text())["sections"]
    for c in cheat:
        if not all(isinstance(c.get(k), str) and c[k].strip() for k in ("id", "title", "trick")):
            problems.append(f"cheatsheet:{c.get('id')}: id, title and trick must be strings")
        if not c.get("rows") or any(len(r) != len(c.get("cols", [])) for r in c["rows"]):
            problems.append(f"cheatsheet:{c.get('id')}: every row needs len(cols) cells")
    print(f"cheatsheet sections={len(cheat)} rows={sum(len(c['rows']) for c in cheat)}")

    # numbers, days, months: also loaded as-is; every item must be "spanish — meaning"
    basics = json.loads((DATA / "basics.json").read_text())["sections"]
    for b in basics:
        for item in (i for g in b["groups"] for i in g["items"]):
            if len(item.split(" — ")) != 2:
                problems.append(f"basics:{b['id']}: bad item {item!r}")
    print(f"basics sections={len(basics)} words={sum(len(g['items']) for b in basics for g in b['groups'])}")

    layers = sum(len(t["layers"]) for t in topics)
    eps = sorted({l["episode"] for t in topics for l in t["layers"]})
    gaps = [e for e in range(1, len(lessons) + 1) if e not in eps]
    print(f"topics={len(topics)} layers={layers} vocab={sum(len(t['vocab']) for t in topics)}")
    print(f"episodes covered={len(eps)}/{len(lessons)}  gaps={gaps}")
    from collections import Counter
    for b, n in Counter(t["branch"] for t in topics).most_common():
        print(f"  {b:14s} {n} topics")
    multi = [t for t in topics if len(t["layers"]) > 1]
    print(f"accumulating topics (>1 layer)={len(multi)}")
    if problems:
        print("\nPROBLEMS:")
        for p in problems:
            print(" -", p)
    return 0

if __name__ == "__main__":
    sys.exit(main())
