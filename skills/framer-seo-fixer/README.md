# framer-seo-fixer

A Claude Code skill that applies on-page SEO fixes directly to any Framer project. Reads the canvas, finds what's broken, batches CMS edits via `@framer/agent`, applies safe fixes automatically, surfaces risky ones for approval.

## What it does

Eleven on-page SEO fix patterns, all self-contained:

1. **Titles** — length trims + CTR-driven rewrites
2. **Meta descriptions** — length + CTR
3. **Alt text** — decorative auto-fix, section-based template alts, per-image vision (proposal)
4. **Redirect-link cleanup** — anchors pointing at stale URLs get rewritten to canonicals
5. **Anchor text quality** — replaces generic anchors ("click here", "read more") with destination titles
6. **Schema markup** — Article, FAQ, Organization JSON-LD proposals
7. **Content freshness** — bumps stale year tokens (`2024` → current year) on recently-updated content
8. **Canonical tags** — verifies and auto-fixes stale canonicals
9. **OpenGraph image** — binds CMS image fields to social previews
10. **RedirectNode hygiene** — collapses chains, deletes stale redirects
11. **Internal linking** — orphans, single-dofollow, hub-and-spoke, anchor distribution

## Three tiers

The skill auto-detects which data sources you have connected and gracefully degrades.

| Tier | Requires | Adds |
|---|---|---|
| **Tier 1 — Framer only** | `@framer/agent` connected | All structural detection — works for free |
| **Tier 2 — + Google Search Console** | GSC MCP server connected | CTR-driven rewrites, traffic-weighted prioritization, decay detection, long-tail term gaps |
| **Tier 3 — + Ahrefs** | Ahrefs MCP server connected | Backlink-aware suggestions, AI citation tracking, competitor analysis, pre-crawled site audit |

Most users run on Tier 1 for free. Tier 2 unlocks the highest-ROI insights (CTR is where the money is). Tier 3 is for sites large enough to benefit from external crawl data.

## Install

Clone into your Claude Code skills directory:

```bash
git clone https://github.com/<your-fork>/framer-seo-fixer.git ~/.claude/skills/framer-seo-fixer
```

Or `cp -r` the directory in place.

## Prerequisites

- Claude Code installed
- A Framer project (any plan)
- `@framer/agent` CLI (auto-installed on first invocation via `npx @framer/agent@latest setup`)

Optional for higher tiers:
- Google Search Console MCP server + GSC verified for your domain
- Ahrefs MCP server + Ahrefs API access

## Usage

In Claude Code, just ask:

```
fix the SEO on my Framer site
```

```
tighten my title tags
```

```
find orphan pages
```

```
add FAQ schema to my blog
```

The skill auto-loads, detects your tier, asks for your Framer project URL on first run, caches the project structure, and runs the appropriate fix patterns.

### Three-tier policy

Every fix is classified:

- **GREEN** — applied automatically to staging
- **YELLOW** — proposed; you approve item by item
- **RED** — logged for your review, never auto-acted

No fix ever goes to production automatically. Staging only.

## Hard guardrails

- Never auto-edits the home page (`/`)
- Never auto-edits applied layout templates (site-wide blast radius)
- Caps per-page edits at 5 simultaneous SETs (more = escalate to YELLOW)
- Never auto-deploys to production
- Refuses to publish if your project has pre-existing CodeErrors blocking publish — surfaces the blocker instead

## Architecture

```
~/.claude/skills/framer-seo-fixer/
├── SKILL.md       # Skill body — invocation logic, fix patterns, code samples
├── README.md      # This file
└── LICENSE        # MIT
```

The skill body is fully self-contained. No external sub-skill dependencies — though it can optionally invoke `seo-content-refresh`, `seo-decay-monitor`, or `seo-eval-ledger` if you have them installed for deeper strategic analysis.

## Contributing

Issues and PRs welcome. Bias toward:

- More auto-discovery (less hardcoded assumption about CMS field names)
- More gracefully degrading detection when MCP servers are unavailable
- More tier-2 detection patterns that need only GSC (the free upgrade tier)

## License

MIT — see [LICENSE](LICENSE).

## What this skill is NOT

- Not a full SEO suite. It's a fixer — it edits Framer.
- Not a crawler — though it walks the Framer canvas directly, which covers most on-page detection without an external crawler.
- Not a content strategy tool — RED-tier findings get surfaced, not solved.
- Not a competitor analysis tool — that's what Tier 3 (Ahrefs) is for.
