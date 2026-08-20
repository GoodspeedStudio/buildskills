---
name: figma-readiness
description: Check whether a Figma file is structurally fit to hand to a developer or a translation agent before anyone starts building. Flags missing auto layout, unresolvable styles, fonts that do not exist in the target tool, Figma variants that will not transfer, uncomponentised repeats, and raster icons. Returns a per-page READY / READY WITH NOTES / NOT READY verdict with a blocking list. Use when the user says "is this Figma file ready", "check the Figma before we build", "why is this design going to be painful", "audit this Figma file", "handoff check", or shares a Figma URL ahead of a build.
category: Design
tags: [figma, audit, handoff]
tools: figma
---

# Figma Readiness

Most of what goes wrong in a design-to-build translation was decided days
earlier, in the design file. Nothing on the build side can recover structure that
was never in the Figma — an absolutely positioned frame does not become a
responsive stack because the developer is good.

This skill checks the file is fit to send **before** someone spends a day
discovering it wasn't.

It reads. It does not edit. Fixing the file stays with the designer.

## When to run it

- Before a design is handed to a developer or a translation agent
- Before quoting a build from a Figma file someone else made
- At the end of design, as the designer's own pre-flight

Run it per page, not per file. A file is rarely uniformly ready, and "the file is
80% ready" is not actionable — "these four pages are ready, this one is not, and
here is why" is.

## Reading the file

Use the Figma MCP tools:

- `get_metadata` — the node tree, cheap. Start here for structure and naming.
- `get_design_context` — layout, styles and properties for a selected node.
- `get_variable_defs` — the variables and styles actually defined in the file.
- `get_screenshot` — only when you need to see it to judge it.

Work top-down. Pull metadata for the page, identify the top-level sections, then
go deeper only into sections that look suspect. Do not serialise an entire large
file — you will spend the context budget on frames that were fine.

If a node cannot be read, say so in the coverage line. Never let an unread frame
look like a clean one.

## The checks

### BLOCK — translation will guess, fail, or have to be redone

**No auto layout.** A frame laid out with absolute positioning carries no intent
about how it should behave at any other width. It arrives as a pile of
coordinates, and it costs more to fix afterwards than to rebuild. This is the
single most expensive thing on the list.

**Fonts that do not exist in the target tool.** Fonts do not come across in a
Figma-to-Framer translation at all. A font that is not available natively, not
uploadable, and not licensed for web is a hard stop, not a substitution the
builder should make silently.

**Text that cannot wrap.** Fixed-width text nodes, or text set to a fixed size
inside a fixed parent, will overflow or clip the moment the container changes.
Flag the node and the container together — the fix is usually on the parent.

**Fixed widths that should fill.** A section pinned at 1440 tells the builder
nothing about behaviour at 1441 or at 375. Distinguish deliberate max-widths
(fine, and worth recording) from unconsidered fixed widths (blocking).

### WARN — it will build, but worse

**Styles that do not resolve to a token.** A colour, type style, spacing value,
radius or effect that is a raw value rather than a named variable will get
translated as a one-off. That is how a parallel style set gets created alongside
the real one. Report the raw value and the nearest existing token, and let a
person decide.

**Figma variants.** Component variants do not transfer. They have to be rebuilt
natively in the target tool. Not blocking — but the build estimate is wrong if
nobody counted them, so count them.

**Repeated elements that were never made components.** Three cards with the same
structure and different content is a component that was not made. Flag the repeat
group and the number of instances; the count is the argument.

**Complex vectors.** Deep vector networks are slow to render and painful to
maintain. Recommend flattening, and say which nodes.

**Raster icons.** A PNG icon should be an SVG. Cheap to fix in the design file,
irritating to fix after build.

### NOTE — hygiene

**Layers still called `Frame 247`.** Meaningless names make every downstream
conversation harder, and an agent matching against your component library has
nothing to match on. Propose a semantic name from the content of the node rather
than just flagging it — `Frame 247` → `pricing-card-tier-2` is useful; "rename
this" is not.

**Detached instances.** Worth knowing about. Not worth blocking on.

**Hidden layers left in the file.** Note them; they are usually abandoned work,
occasionally load-bearing.

## Core rule

**Score per page, and separate blocking from advisory.**

Missing auto layout is blocking. A badly named layer is advisory. Drawing that
line is the entire skill — see the severity model in
[CONTEXT.md](../../CONTEXT.md#4-severity-and-where-the-line-sits).

Resist grading up. A readiness report where everything is a blocker is one nobody
reads twice, and the next file gets sent without checking.

## The three columns

| AUTOMATE | SUGGEST | HUMAN |
|---|---|---|
| Every check above | Semantic layer names | Whether to ship a NOT READY page anyway |
| Instance and variant counts | Nearest existing token for a raw value | Any change to the design file |

This skill never edits the Figma file.

## Output

A verdict per page, then the findings:

```
PAGE: Pricing                                   NOT READY
  coverage: 34/34 top-level nodes read

  BLOCK  Hero / container            No auto layout — 12 children absolutely positioned
  BLOCK  Body                        Font "Söhne Breit" unavailable in Framer
  WARN   Tier cards                  3 identical structures, not a component
  WARN   Tier card / price           #1A1A1A is a raw value — nearest token: text/primary
  NOTE   Frame 247                   Proposed name: pricing-card-tier-2

PAGE: About                                     READY WITH NOTES
  coverage: 18/18 top-level nodes read

  NOTE   Frame 12                    Proposed name: team-grid
```

Verdicts:

- **READY** — no BLOCK, no WARN
- **READY WITH NOTES** — no BLOCK
- **NOT READY** — one or more BLOCK

Close with the receipt: pages checked, nodes unreadable, and the blocking count.
If any node could not be read, the page cannot be READY — it is UNKNOWN, and say
so.

## Success test

The translator never receives a page it has to guess about.

Measured properly: no page enters translation with a blocking structural issue,
and the build estimate stops being wrong because someone forgot to count the
variants.
