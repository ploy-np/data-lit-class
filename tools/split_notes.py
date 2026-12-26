#!/usr/bin/env python3
"""Move inline speaker notes out of the public slides into the private speaker-notes/ folder.

Usage:  python3 tools/split_notes.py                  (every deck in the site folder)
        python3 tools/split_notes.py ch03-xyz.html    (one or more decks)

Draft a slide with <aside class="notes">…</aside>, then run this before committing. Each note moves to
speaker-notes/<deck>.js (git-ignored) under a key, and its slide gets data-note="key".
Notes already in the private file are kept, so it is safe to run again.
To change a note later, edit speaker-notes/<deck>.js directly.
"""
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
ASIDE = re.compile(r'\n?[ \t]*<aside class="notes">(.*?)</aside>', re.S)
SECTION = re.compile(r"<section\b[^>]*>.*?</section>", re.S)
KEY = re.compile(r'\sdata-note="([^"]+)"')
ENTRY = re.compile(r'^"([^"\n]+)": `((?:\\.|[^`\\])*)`,?$', re.S | re.M)


def load(path):
    if not path.exists():
        return {}
    text = path.read_text(encoding="utf-8")
    notes = {k: re.sub(r"\\([\\`$])", r"\1", v) for k, v in ENTRY.findall(text)}
    if len(notes) != len(re.findall(r'^"[^"\n]+": `', text, re.M)):
        sys.exit(f"{path}: cannot read every note, so nothing was changed. Check the quotes and commas.")
    return notes


def dump(path, deck, notes):
    esc = lambda s: s.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")
    body = "\n\n".join(f'"{k}": `{esc(v)}`,' for k, v in notes.items())
    path.parent.mkdir(exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(f"// PRIVATE speaker notes for {deck}. Git-ignored: never publish.\n"
                   f"window.SPEAKER_NOTES = {{\n\n{body}\n\n}};\n", encoding="utf-8")
    tmp.replace(path)


def split(html_path):
    text = html_path.read_text(encoding="utf-8")
    store = html_path.parent / "speaker-notes" / (html_path.stem + ".js")
    if not ASIDE.search(text):
        return 0
    notes = load(store)
    used = set(notes) | set(KEY.findall(text))
    seen = set()
    moved = 0

    def one(match):
        nonlocal moved
        sec = match.group(0)
        found = ASIDE.findall(sec)
        tag = sec[: sec.index(">") + 1]
        key = KEY.search(tag)
        key = key.group(1) if key else None
        if not found:
            seen.add(key)
            return sec
        sec = ASIDE.sub("", sec)
        if key in seen:                         # slide copied from another one: give it its own key
            sec = KEY.sub("", tag) + sec[len(tag):]
            tag, key = KEY.sub("", tag), None
        if key is None:
            n = 1
            while f"n{n:03d}" in used:
                n += 1
            key = f"n{n:03d}"
            used.add(key)
            sec = tag[:-1] + f' data-note="{key}">' + sec[len(tag):]
        seen.add(key)
        if key in notes and notes[key] not in found:
            found.insert(0, notes[key])         # keep the note this slide already had
        notes[key] = "\n".join(found)
        moved += len(found)
        return sec

    text = SECTION.sub(one, text)
    if 'class="notes"' in text:
        sys.exit(f"{html_path.name}: a note is outside a slide, so nothing was changed.")
    dump(store, html_path.name, notes)          # private copy first, so a note is never lost
    html_path.write_text(text, encoding="utf-8")
    return moved


def rebuild(html_path):
    """For build scripts that regenerate a whole deck: start its private file afresh, keeping a .bak copy."""
    store = html_path.parent / "speaker-notes" / (html_path.stem + ".js")
    if store.exists():
        store.replace(store.with_suffix(".js.bak"))
    return split(html_path)


if __name__ == "__main__":
    decks = [Path(a).resolve() for a in sys.argv[1:]] or sorted(SITE.glob("*.html"))
    for deck in decks:
        n = split(deck)
        if n:
            print(f"{deck.name}: moved {n} notes to speaker-notes/{deck.stem}.js")
