#!/usr/bin/env python3
"""
Build an Agent Skills Discovery index (RFC v0.2.0) plus the flat upload bundle
that goes with it.

Reads every skills/<name>/SKILL.md in this repo, plus any extra skill files
passed with --extra, copies them into a flat output directory, and writes
index.json with a sha256 digest computed from the exact bytes that will be
served.

Run this after editing any skill. A stale digest makes a validating agent
reject the skill outright, which is worse than not publishing it at all.

    python3 tools/build-discovery-index.py \
        --base-url https://goodspeed.studio \
        --skills-path /agent-skills \
        --out dist

Add site-specific skills that live outside this repo:

    --extra ../site-skills/goodspeed-engagement.md
"""

import argparse
import hashlib
import json
import pathlib
import re
import shutil
import sys

FRONTMATTER = re.compile(r"\A---\s*\n(.*?)\n---\s*\n", re.S)


def parse_frontmatter(text, path):
    """Pull name and description out of the YAML frontmatter.

    Deliberately not using a YAML library — the frontmatter here is two flat
    string fields, and adding a dependency to read them is not worth it.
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
            # folded continuation line
            fields[key] += " " + line.strip()

    for required in ("name", "description"):
        if not fields.get(required):
            sys.exit(f"error: {path} frontmatter is missing '{required}'")

    name = fields["name"]
    if not re.fullmatch(r"[a-z0-9-]+", name):
        sys.exit(f"error: {path} name '{name}' must be lowercase alphanumeric and hyphens")

    return name, " ".join(fields["description"].split())


def collect(repo_root, extras):
    found = []
    for skill_md in sorted(repo_root.glob("skills/*/SKILL.md")):
        found.append(skill_md)
    for extra in extras:
        p = pathlib.Path(extra).expanduser().resolve()
        if not p.is_file():
            sys.exit(f"error: --extra {extra} not found")
        found.append(p)
    if not found:
        sys.exit("error: no skills found")
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-url", required=True, help="e.g. https://goodspeed.studio")
    ap.add_argument("--skills-path", default="/agent-skills",
                    help="path the .md files will be served from")
    ap.add_argument("--out", default="dist", help="output directory")
    ap.add_argument("--extra", action="append", default=[],
                    help="additional SKILL.md files to include (repeatable)")
    args = ap.parse_args()

    repo_root = pathlib.Path(__file__).resolve().parent.parent
    base = args.base_url.rstrip("/")
    skills_path = "/" + args.skills_path.strip("/")

    out = pathlib.Path(args.out).resolve()
    bundle = out / skills_path.strip("/")
    wellknown = out / ".well-known" / "agent-skills"
    for d in (bundle, wellknown):
        d.mkdir(parents=True, exist_ok=True)

    entries, seen = [], {}

    for src in collect(repo_root, args.extra):
        text = src.read_text(encoding="utf-8")
        name, description = parse_frontmatter(text, src)

        if name in seen:
            sys.exit(f"error: duplicate skill name '{name}' ({seen[name]} and {src})")
        seen[name] = src

        dest = bundle / f"{name}.md"
        shutil.copyfile(src, dest)

        # Hash the destination file, not the source — the digest must describe
        # exactly what gets served.
        digest = hashlib.sha256(dest.read_bytes()).hexdigest()

        entries.append({
            "name": name,
            "type": "skill-md",
            "description": description,
            "url": f"{base}{skills_path}/{name}.md",
            "digest": f"sha256:{digest}",
        })
        print(f"  {name:28} {dest.stat().st_size:>6} B  sha256:{digest[:16]}…")

    index = {
        "$schema": "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
        "skills": entries,
    }
    index_path = wellknown / "index.json"
    index_path.write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")

    print(f"\n{len(entries)} skills → {out}")
    print(f"  upload {bundle}/*.md          to {skills_path}/")
    print(f"  upload {index_path}  to /.well-known/agent-skills/")


if __name__ == "__main__":
    main()
