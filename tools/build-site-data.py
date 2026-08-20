#!/usr/bin/env python3
"""
Build site-data.json — the single file the docs/ site fetches to render itself.

Reads every skills/<name>/SKILL.md, pulls the frontmatter plus the whole
markdown body, and writes one JSON file into the site directory. The site is
static: no build step for the HTML, no server, no database. The repo is the
database and this is the export.

    python3 tools/build-site-data.py

Run it after editing any skill. The GitHub Pages workflow runs it on every push
to main, so in practice you only run it by hand to preview locally.

Dates come from git history rather than file mtime, because a fresh clone has
no meaningful mtimes and the site shows "recently updated" ordering.
"""

import argparse
import json
import pathlib
import re
import subprocess
import sys

FRONTMATTER = re.compile(r"\A---\s*\n(.*?)\n---\s*\n", re.S)
H1 = re.compile(r"^#\s+(.+?)\s*$", re.M)


def parse_frontmatter(text, path):
    """Same flat-field parser as build-discovery-index.py.

    Kept deliberately duplicated rather than shared: these two tools have
    different failure modes (a bad digest breaks agents, a bad site field
    breaks a card) and coupling them means one can't change without the other.
    """
    m = FRONTMATTER.match(text)
    if not m:
        sys.exit(f"error: {path} has no frontmatter block")

    fields, key = {}, None
    for line in m.group(1).split("\n"):
        header = re.match(r"^([a-zA-Z_-]+):\s*(.*)$", line)
        if header:
            key = header.group(1)
            fields[key] = header.group(2).strip()
        elif key and line.startswith((" ", "\t")):
            fields[key] += " " + line.strip()

    for required in ("name", "description"):
        if not fields.get(required):
            sys.exit(f"error: {path} frontmatter is missing '{required}'")

    return fields, text[m.end():]


def parse_list(raw):
    """Flat comma list, with or without brackets. Keeps the frontmatter to
    two-space YAML that the discovery-index parser can also read."""
    if not raw:
        return []
    return [t.strip() for t in raw.strip("[]").split(",") if t.strip()]


def git_date(repo_root, path, first=False):
    """Author date of the first or most recent commit touching path."""
    cmd = ["git", "-C", str(repo_root), "log", "--format=%aI"]
    if first:
        cmd += ["--diff-filter=A"]
    else:
        cmd += ["-1"]
    cmd += ["--", str(path)]
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=10).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return None
    if not out:
        return None
    return out.splitlines()[-1] if first else out.splitlines()[0]


def display_name(body, fallback):
    """The site shows the H1 from the body, which reads better than the slug."""
    m = H1.search(body)
    return m.group(1) if m else fallback.replace("-", " ").title()


def tagline(body):
    """First real paragraph after the H1 — the one-line pitch on the card.

    Skips headings, blockquotes, tables, code fences and the bold one-liners
    the skills use for their edit/report declaration, so a card never opens
    with '**This skill reports. It changes nothing.**'
    """
    lines, para, started = body.split("\n"), [], False
    for line in lines:
        s = line.strip()
        if not started:
            if s.startswith("# "):
                started = True
            continue
        if not s:
            if para:
                break
            continue
        if s.startswith(("#", ">", "|", "```", "**", "- ", "* ", "1.")):
            if para:
                break
            continue
        para.append(s)
    return strip_inline(" ".join(para)) if para else ""


def strip_inline(s):
    """Flatten inline markdown — a card shows text, not syntax."""
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)   # links → their text
    s = re.sub(r"`([^`]+)`", r"\1", s)                  # code spans
    s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)           # bold
    s = re.sub(r"(?<![\w*])\*([^*]+)\*(?![\w*])", r"\1", s)  # italics
    s = re.sub(r"(?<![\w_])_([^_]+)_(?![\w_])", r"\1", s)
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="docs/site-data.json")
    args = ap.parse_args()

    repo_root = pathlib.Path(__file__).resolve().parent.parent
    marketplace_path = repo_root / ".claude-plugin" / "marketplace.json"
    marketplace = json.loads(marketplace_path.read_text(encoding="utf-8"))
    plugin = marketplace["plugins"][0]

    skills, seen = [], {}
    for skill_md in sorted(repo_root.glob("skills/*/SKILL.md")):
        text = skill_md.read_text(encoding="utf-8")
        fields, body = parse_frontmatter(text, skill_md)
        name = fields["name"]

        if name in seen:
            sys.exit(f"error: duplicate skill name '{name}' ({seen[name]} and {skill_md})")
        seen[name] = skill_md

        if name != skill_md.parent.name:
            sys.exit(f"error: {skill_md} declares name '{name}' but sits in "
                     f"'{skill_md.parent.name}/' — the site links by directory")

        rel = skill_md.relative_to(repo_root)

        # Anything shipped alongside SKILL.md — config templates, references.
        extras = sorted(
            p.name for p in skill_md.parent.iterdir()
            if p.is_file() and p.name != "SKILL.md"
        )

        skills.append({
            "name": name,
            "displayName": display_name(body, name),
            "description": " ".join(fields["description"].split()),
            "tagline": tagline(body),
            "category": fields.get("category", "Uncategorised"),
            "mode": fields.get("mode", ""),
            "tags": parse_list(fields.get("tags")),
            "tools": parse_list(fields.get("tools")),
            "toolsOptional": parse_list(fields.get("tools_optional")),
            "worksWith": parse_list(fields.get("works_with")),
            "path": str(rel),
            "bytes": len(text.encode("utf-8")),
            "words": len(body.split()),
            "extraFiles": extras,
            "created": git_date(repo_root, rel, first=True),
            "updated": git_date(repo_root, rel),
            "content": text,
        })

    if not skills:
        sys.exit("error: no skills found")

    out_path = pathlib.Path(args.out)
    if not out_path.is_absolute():
        out_path = repo_root / out_path
    out_path.parent.mkdir(parents=True, exist_ok=True)

    data = {
        # Deliberately not a timestamp: a build-time clock changes site-data.json
        # on every run and makes every deploy a diff even when nothing changed.
        "marketplace": {
            "name": marketplace["name"],
            "description": marketplace["description"],
            "displayName": plugin.get("displayName", marketplace["name"]),
            "repository": plugin.get("repository", ""),
            "homepage": plugin.get("homepage", ""),
            "owner": marketplace["owner"],
            "license": plugin.get("license", ""),
        },
        "skills": skills,
    }
    out_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    for s in skills:
        tools = ", ".join(s["tools"]) or "no tools"
        print(f"  {s['name']:28} {s['category']:8} {s['words']:>5} w   {tools}")
    print(f"\n{len(skills)} skills → {out_path.relative_to(repo_root)} "
          f"({out_path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
