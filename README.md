# Spanish Map (Language Transfer)

A read-only, interactive mind map for reviewing the **Language Transfer** Spanish
course (the Thinking Method, by Mihalis Eleftheriou). Built for getting back in
after skipped days: move the episode slider and the map only shows what you have
actually reached.

**No login, no backend, no tracking.** Two files do the work: `index.html` and
`curriculum.json`.

## The idea

Most course notes are organised *per episode*, which is useless for review —
one idea ends up scattered across five lessons. Here the unit is the **concept**,
and concepts **accumulate layers** as you progress.

For example, "Verb groups and person endings" is a single node that gains a
layer at episodes 11, 12, 17, 18 and 19 — it never splits into five leaves just
because five episodes touched it. Episode 18 adds `-er → -emos, -ir → -imos`
to the node you already know rather than starting a new one.

Sub-ideas that genuinely depend on a parent (like "when `le` turns into `se`"
under "It, him, and to him") hang off it as a child branch.

## Features

- **Episode slider** in the top bar, always visible. Arrow keys and ± also work.
- **Mind map** with 11 thematic branches, drag to pan, scroll to zoom, `⤢` to fit.
- **Detail panel** showing every unlocked layer of a concept, with real endings
  and example sentences, plus a per-concept vocabulary bank.
- **Cheatsheet view** of everyday phrases for life in Spain — what to say and
  what comes back — always fully visible.
- **Episodes view** listing what each lesson actually *added*, plus a cumulative
  vocabulary bank grouped by branch.
- Your episode, selected concept and view are remembered in `localStorage`.

## Run locally

```bash
python3 -m http.server 4173
# then open http://127.0.0.1:4173
```

Any static server works. There is no build step.

## Editing the material

`curriculum.json` is generated — edit the source instead:

```bash
# edit data/part1.json, then:
python3 tools/merge.py
```

`tools/merge.py` merges topics sharing an `id` (concatenating their layers),
validates branch names and episode ranges, sorts layers by episode, and reports
coverage gaps. `data/lessons.json` holds the 68 lesson titles.

### Data shape

```jsonc
{
  "id": "present-tense-endings",   // topics sharing an id are merged
  "branch": "verbs-present",       // one of the 11 branch ids
  "parent": null,                  // or another topic id, for a sub-branch
  "title": "Verb groups and person endings",
  "gist": "shown on the map node",
  "layers": [
    { "episode": 18,
      "heading": "The we form for -er and -ir verbs",
      "trick": "We form: **-er** → **-emos**, **-ir** → **-imos**",   // optional
      "table": {                                                     // optional
        "cols": ["Who", "-er (comer)", "-ir (vivir)"],
        "rows": [["nosotros", "com**emos**", "viv**imos**"]]
      },
      "text": "Explanation carrying the actual endings.",
      "examples": ["comer → comemos — we eat"] }
  ],
  "vocab": ["comemos — we eat"]
}
```

Each layer renders as a reminder card: heading → `trick` (one short line,
under ~90 characters) → `table` → `text` → `examples`. `trick` and `table`
are optional; add them only where the layer has a mechanical rule or a
paradigm. In tricks and table cells, `**x**` renders bold in the branch colour
(use it for endings). Keep tables small (≤ 4 columns, ≤ ~8 rows) and every
row the same length as `cols` — `merge.py` rejects anything else. A table must
only contain forms taught up to its own episode, since later layers stay
hidden until the slider reaches them.

`data/cheatsheet.json` holds the **Cheatsheet** view: everyday Spain Spanish
phrases with the reply you'll hear. It is loaded directly by the app (not merged,
not tied to the episode slider); each section is
`{ id, title, trick, cols, rows, notes[] }` with the same `**bold**` markup.
`merge.py` checks its rows match `cols`.

`data/basics.json` holds the **Numbers**, **Days** and **Months** sub-pages of the
Vocabulary view (next to Course words, not tied to the slider). Each section is
`{ id, title, tab?, color, trick, groups: [{ label, items: ["lunes — Monday"] }], notes[] }`.

Branch ids: `sound`, `cognates`, `nouns`, `pronouns`, `verbs-present`,
`verbs-past`, `verbs-future`, `verbs-perfect`, `ser-estar`, `structure`,
`expressions`.

## Layout notes

The map uses a two-pass layout: nodes are rendered, their real heights are
measured, then everything is positioned from those measurements. Nothing is
placed by percentage, so leaves cannot overlap however many concepts unlock.
Branch groups are packed into balanced columns to keep the canvas wide rather
than a long vertical ribbon.

## Verifying a change

`tools/cdp.py` drives a headless Chromium over the DevTools Protocol:

```bash
chromium --headless=new --remote-debugging-port=9222 \
  --user-data-dir=/tmp/chromium-hermes &

python3 tools/cdp.py eval http://127.0.0.1:4173 "$(cat tools/probe.js)"
python3 tools/cdp.py shot http://127.0.0.1:4173 out.png 1600 1000
```

`tools/probe.js` reports node count, canvas size and — the useful one — a
geometric **overlap count**, which should always be `0`.

## Credit

All teaching content derives from **Language Transfer**, which is free and
donation-funded: <https://www.languagetransfer.org/support>. Lesson notes were
taken from the community write-ups at
[languagetransfertribute.com](https://languagetransfertribute.com/lessons/).
This is a personal study aid, not an official product.
