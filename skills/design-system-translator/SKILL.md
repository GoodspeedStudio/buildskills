---
name: design-system-translator
description: Reconcile a client's Figma variables and styles onto an existing design system without creating a parallel set of near-duplicate tokens alongside it. Maps colour, typography, spacing, radii, effects and component names against the tokens you already have, reports exact matches, near matches and genuine conflicts. Use when the user says "map these Figma variables", "reconcile the design system", "we keep getting duplicate tokens", "translate this Figma into our tokens", or starts a build from a design file made outside their own system.
category: Design
tags: [figma, design-systems, tokens]
tools: figma
---

# Design System Translator

Your starter file already holds the tokens. What it cannot do is map a *client's*
Figma variables onto those names — which is why every project quietly grows a
second set of styles that look almost like the first set.

This skill does the reconciliation. It reports a mapping; it does not silently
apply one.

## The problem it actually solves

A near-duplicate style is worse than no style.

No style is visible — someone will notice a raw hex and fix it. A token called
`text/primary-2` sitting next to `text/primary`, three hundredths apart in
lightness, is invisible forever. Nothing later in the build will catch it,
because everything later in the build assumes the token set is correct.

So the job is not "create tokens for this design". It is "find out which of these
values you already have".

## Reading both sides

**The incoming design** — Figma MCP:

- `get_variable_defs` — the variables and styles actually defined
- `get_design_context` — resolved values on real nodes, which is what matters
  when a variable is defined but unused, or used but not defined

**The existing system** — wherever your tokens live: the starter file, a tokens
JSON, a Framer project's styles, a CSS custom property block. Read it first.

Read the existing system **before** you read the incoming design. An agent that
loads the client's palette first anchors on it and starts proposing new names.
Load yours first and the job becomes matching, which is the job.

## What to map

| Category | Match on |
|---|---|
| Colour | Perceptual distance, not hex equality — see below |
| Typography | Family, weight, size, line height, letter spacing, as a set |
| Spacing | Value against your scale, including whether their scale has a different base |
| Radii | Value, and whether they use a consistent scale at all |
| Effects | Shadow stacks, blurs — usually the messiest category |
| Component names | Against your component register, by purpose not by name |

### Matching colour properly

Hex equality is too strict and "looks similar" is too loose. Compare in a
perceptual space (Lab / OKLCH) and band the result:

- **ΔE < 1** — exact for all practical purposes. Automate the mapping.
- **ΔE 1–3** — near match. Suggest it; a person confirms.
- **ΔE 3–5** — arguable. Suggest with both values shown.
- **ΔE > 5** — genuinely different. Either it is a new token or the design is
  wrong. Human decision.

Report the number. "Close to `brand/accent`" starts an argument; "ΔE 2.1 from
`brand/accent`" ends one.

### Matching typography

Match the whole set, not the family. Two styles sharing a family and size but
differing in line height are not the same style, and treating them as one is how
vertical rhythm breaks on the one page nobody checked.

Where their scale has more steps than yours, say so explicitly — that is a
conversation about the system, not a mapping problem to solve quietly.

### Conflicts

Where two incoming values map to one of your tokens, or one incoming value sits
equidistant between two of yours, **report both and average neither**. Averaging
is the specific failure this skill exists to prevent.

## Core rule

**Translate; do not duplicate.**

If an approved token already exists, use it. A new token requires a stated
reason, recorded in the receipt.

## The three columns

| AUTOMATE | SUGGEST | HUMAN |
|---|---|---|
| Exact matches (ΔE < 1, identical type sets) | Near matches, with the distance shown | Conflicts and equidistant values |
| Inventory of what exists on both sides | Proposed names for genuinely new tokens | Approving any new token |

## Output

A mapping table, grouped by confidence:

```
EXACT — 23 mappings, safe to apply
  #0F172A            → color/text/primary          ΔE 0.4
  Inter 16/24 400    → type/body/base              identical
  ...

NEAR — 6 mappings, confirm each
  #0F1729            → color/text/primary          ΔE 2.1
  Inter 15/22 400    → type/body/base              size -1, line-height -2
  ...

CONFLICT — 3, human decision
  #2563EB / #2C6BF0  → both nearest color/brand/accent (ΔE 1.8 / 2.4)
                       two incoming values, one token
  24px               → equidistant space/5 (20) and space/6 (28)
  ...

NEW — 2, reason required
  #F59E0B            → nothing within ΔE 5. Proposed: color/status/warning
  ...

UNMAPPED — 4 incoming values used on canvas but not defined as variables
```

Close with the receipt: how many incoming values were found, how many mapped to
existing tokens, how many new tokens are proposed and why, and anything on the
canvas using a raw value that was never a variable at all.

## Form

Skill first. Move it to an agent only if reconciling two *live* systems — both
changing under you — turns out to need judgement rather than rules. On most
projects it does not.

## Success test

Zero new tokens created where an approved equivalent already exists.

Measured properly: count the tokens in the system at project start and at
handover. The delta should equal the number of new tokens that were explicitly
approved, with a reason, and nothing else.
