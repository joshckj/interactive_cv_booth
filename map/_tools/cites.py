#!/usr/bin/env python3
"""Check every citation in the map: `name` (`path:line`) must have that name on that line of that file.

    python -I map/_tools/cites.py [--fix]

Prints each one that is wrong and where the name is defined now. --fix rewrites the line numbers it is sure of: those where the
name is defined in exactly one place in the file. Exit 1 if any are left wrong. Standard library only.
"""
import re
import sys
from pathlib import Path

MAP = Path(__file__).resolve().parent.parent
ROOT = MAP.parent
CITE = re.compile(r"`([\w$]+)` \(`([^`:]+):(\d+)`\)")
fix, wrong, seen = "--fix" in sys.argv, 0, 0


def defined(name, lines):
    n = re.escape(name)
    pat = re.compile(rf"^\s*(?:export\s+)?(?:async\s+)?(?:const|let|var|function|class|def)\s+(?:[^=;]*,\s*)?{n}(?![\w$])")
    return [i for i, l in enumerate(lines, 1) if pat.match(l)]


for card in sorted(MAP.rglob("*.md")):
    if "_templates" in card.parts:
        continue
    text = card.read_bytes().decode("utf-8")

    def check(m):
        global wrong, seen
        seen += 1
        name, path, line = m[1], m[2], int(m[3])
        where = card.relative_to(ROOT).as_posix()
        if not (ROOT / path).is_file():
            wrong += 1
            print(f"{where}: {path} is gone ({name})")
            return m[0]
        lines = (ROOT / path).read_text(encoding="utf-8-sig").splitlines()
        if line <= len(lines) and re.search(rf"(?<![\w$]){re.escape(name)}(?![\w$])", lines[line - 1]):
            return m[0]
        now = defined(name, lines)
        if fix and len(now) == 1:
            print(f"{where}: {name} moved from {line} to {now[0]}, fixed")
            return f"`{name}` (`{path}:{now[0]}`)"
        wrong += 1
        print(f"{where}: {name} is not at {path}:{line}" + (f", try {now}" if now else ", and not defined there any more"))
        return m[0]

    new = CITE.sub(check, text)
    if new != text:
        card.write_bytes(new.encode("utf-8"))
print(f"{seen} citations checked, {wrong} wrong")
sys.exit(1 if wrong else 0)
