---
name: seo-agent
description: Run an autonomous SEO loop over a site you own — review what changed overnight, classify every finding into one of seven action types, produce the artifact, ship it through a blocking safety chain, and post one digest a human reviews after the fact. Covers technical fixes, CTR rewrites, content refreshes, new BOFU articles, internal-link rebuilds, kill/consolidate and strategy escalation. Config-driven and CMS-agnostic. Use when the user says "run the SEO agent", "do today's SEO work", "what should I do in SEO today", "ship the SEO fixes", or when a scheduled daily job fires.
category: Grow
tags: [seo, autonomous, content]
tools: search-console
tools_optional: framer, webflow, wordpress, ahrefs
---

# SEO Agent

Most SEO work is not hard, it is unattended. The title that bleeds clicks at
position 3 stays there for eight months because nobody looked at CTR by position
this week. This skill is the loop that looks.

Five verbs, seven action types, one daily digest. It publishes — which makes it
the exception in this repo, so read [the safety chain](#4-publish) before you run
it against anything you care about.

**This skill edits and publishes.** Everything else in this library reports.

## Configure it first

The agent has no opinions about your site until you give it some. Copy
`config.example.yml` next to the skill and fill it in. Nothing runs without it.

```yaml
site:
  domain: example.com
  staging_url: staging.example.com     # required — the agent never writes
                                       # straight to production
cms:
  adapter: framer | webflow | wordpress | git | manual
  project_id: ""                       # whatever your adapter needs
  staging_first: true                  # ALWAYS. Do not set this false.

data_sources:
  search_console: true                 # the only genuinely required source
  ahrefs:
    enabled: false
    project_id: ""
  crm:
    enabled: false
    landing_page_property: ""          # e.g. first-touch URL property
    conversion_event: ""               # the event that counts as a booking

digest:
  channel: ""                          # Slack channel ID, email, or "stdout"
  time_utc: "08:00"

caps:
  new_articles_per_day: 2
  refreshes_per_day: 5
  max_concurrent_artifacts: 16

clusters:
  - id: example_cluster
    label: What this group of pages is for
    spearheads: [/the-page, /blog/the-other-page]
    seed_terms: [term one, term two]
```

**Clusters are the part people skip and then wonder why the agent writes
irrelevant articles.** A cluster is a set of pages that should rank together and
link to each other. The agent uses them for priority order, cannibalisation
checks and internal-link scope. With no clusters configured it will still run
types 1, 2 and 6, but it will refuse to write new content — correctly, because it
has no scope.

## The five-verb daily loop

### 1. REVIEW

Pull everything the agent acts on, in parallel. Cache to
`state/review-{date}.json` so a re-run in the same day doesn't re-spend API
credits.

| Source | What it gives you | Required |
|---|---|---|
| Search Console — pages, last 90d | Per-URL impressions, clicks, position, CTR | Yes |
| Search Console — queries, last 90d | Striking-distance terms, query drift | Yes |
| Search Console — CTR by position | The benchmark CTR bleed is measured against | Yes |
| Site audit (Ahrefs, Screaming Frog, or equivalent) | New technical issues, health delta | No |
| Rank tracker | Movement on terms you're actually targeting | No |
| Backlink/competitor explorer | New competitor pages, SERP feature changes | No |
| CRM | Which landing pages produced conversions | No |

Without the optional sources the agent still works — it just classifies on
Search Console signal alone and can't diagnose competitive loss.

Cap competitor pulls at once per week. They are the most expensive query you'll
run and the answer rarely changes in a day.

### 2. THINK

Classify every finding into exactly one action type. Apply in order, first match
wins. Thresholds are the defaults; tune them in config once you've watched a few
weeks.

| # | Action type | Trigger | Threshold |
|---|---|---|---|
| 1 | **Technical fix** | New audit issue, broken link, schema error, duplicate DOM block, missing canonical, redirect chain | Severity ≥ medium |
| 2 | **CTR rewrite** | Ranks well, bleeding clicks | `position ≤ 10` AND `CTR < 0.5 × benchmark_at_position` AND `impressions ≥ 1000` / 90d |
| 3 | **Refresh** | Striking distance, or stale and declining | `position 11–20` AND `impressions ≥ 500` / 90d, OR last refresh > 60d with falling clicks |
| 4 | **Write new** | Real demand, no page for it, fits a cluster | No URL in `published-index` for the term; commercial or transactional intent; inside a cluster's `seed_terms` |
| 5 | **Internal link rebuild** | Orphan, anchor drift, broken hub-and-spoke | < 3 internal in-links from the same cluster, OR generic anchor text |
| 6 | **Kill / consolidate** | Impressions with no clicks and no commercial intent | `impressions ≥ 5000` / 90d AND `clicks ≤ 5` AND `position > 30` AND not a cluster spearhead |
| 7 | **Strategy escalation** | The classifier can't resolve it | Category-wide derank, whole SERP gone to AI Overview, audience shift — anything that doesn't fit above |

**CTR benchmark by position.** Type 2 measures against these, not against your
site average:

| Position | 1 | 2 | 3 | 4 | 5 | 6–10 |
|---|---|---|---|---|---|---|
| Expected CTR | 30% | 15% | 10% | 7% | 5% | 3–4% |

Every finding gets tagged with its cluster. Within an action type, higher-priority
clusters are scheduled first. Findings outside every cluster are tagged
`uncategorised` and only ever route to types 1, 2 or 6 — the agent will not write
or refresh content it has no scope for.

Type 2 is almost always the highest-leverage tier on a site that has been running
a while, and it's the cheapest to reverse. Start there.

### 3. WRITE

Each type routes to a handler. Handlers produce an artifact. **No handler
publishes** — publishing is one standard chain, step 4, identical for a
5-character title change and a 2,000-word article.

| Type | Handler |
|---|---|
| 1. Technical fix | Inline. Read the current entry via the CMS adapter, compute a diff, return a patch |
| 2. CTR rewrite | Inline. Generate 3 candidate title + meta + H1 triples, score, pick the winner |
| 3. Refresh | Delegate to a content-refresh skill with the slug and an **additive-only** brief |
| 4. Write new | Delegate to a BOFU writer with the target term, cluster and brief |
| 5. Internal link rebuild | Delegate to an internal-linking skill. Returns a plan applied as per-page edits |
| 6. Kill / consolidate | Inline. Produce a noindex patch plus a 301 into the strongest same-cluster page |
| 7. Strategy escalation | Inline. Write the pattern, three recommended responses, and stop. No artifact ships |

**Scoring for type 2:** keyword-true 40%, within length limits 20%, buyer-intent
verb 20%, recency hook 10%, anti-slop pass 10%.

**Universal write-time guards.** Apply to types 1–6 without exception.

- **Additive-only on refresh.** Never drop currently-ranking content to make room
  for new content. The thing you delete is the thing that was ranking.
- **Cannibalisation check.** Compare the target term against `published-index`.
  If an existing page already ranks ≤10 for it, downgrade type 4 to a type 3 on
  that page. Two of your own pages competing is a self-inflicted wound.
- **Anti-slop self-screen.** Read the generated text back against this list:
  - em-dash density > 0 per 200 words
  - "in today's fast-paced world", "it's important to note", "in conclusion",
    "leverage cutting-edge", "unlock the power of", "game-changing",
    "revolutionize"
  - hedging (might / could / perhaps / may) > 3 per 200 words
  - a definition-style opener on a bottom-of-funnel page

  On fail, rewrite once. On second fail, park as `Needs-Human`. Do not ship it
  and note it in the digest.
- **Point-of-view requirement** for types 3 and 4. If there is no POV note for
  the slug, the agent may still write the artifact but must park it as
  `Needs-Human` with reason "no POV note". Content with nothing to say ranks
  briefly and converts never.

### 4. PUBLISH

The safety chain. Every artifact goes through all six stages regardless of size.
This is the part that makes autonomous publishing defensible.

```
artifact
   │
   ▼
[A] BLOCKING SWEEP  (source-level, against the artifact)
   │   • exactly one H1, logical H2/H3 hierarchy
   │   • no duplicate content blocks in the DOM
   │   • no SEO-critical content trapped in an iframe
   │   • canonical present and correct
   │   • slug matches exactly one URL pattern
   │   • ≥3 internal links out, ≥1 in from a cluster page
   │   • title ≤60 chars, meta ≤155 chars
   │   • structured data validates
   │   • cannibalisation check vs published-index
   │   fail → auto-revise once → still fail → park. Never force-publish.
   ▼ pass
[B] PUBLISH TO STAGING  (CMS adapter)
   ▼
[C] RENDERED-DOM RECHECK  (headless browser against the staging URL)
   │   Re-runs [A] against rendered HTML. Catches render-time bugs that
   │   source-level checks cannot see — this stage earns its keep.
   │   fail → unpublish from staging, park as Needs-Human
   ▼ pass
[D] PROMOTE TO LIVE
   ▼
[E] INDEX  (re-submit sitemap)
   ▼
[F] HASH + LOG  (content hash against slug → one-click revert; append to
                 published-index)
```

**Circuit breakers, evaluated before every [B]:**

- Site health down ≥5 points in 7 days → pause all publishing, warn in the digest
- ≥3 pages deindexed in 7 days → pause
- `state/kill-switch.json` exists → pause. Created and deleted by hand. This is
  your stop button and nothing in the agent may remove it.
- Daily cap reached → pause new work, allow CTR rewrites and refreshes

A paused agent still runs REVIEW and THINK and still posts a digest. You want to
know what it *would* have done.

### 5. DIGEST

One post per day at the configured time. This is the control surface — the human
does not approve artifacts one by one, they read the digest and revert what's
wrong.

```
SEO Agent — {DAY} {DATE}

Technical fixes ({n})
  • {slug} — {what changed}

CTR rewrites ({n})
  • {slug} — "{old title}" → "{new}" — CTR {x}% at pos {p}, target ≥{y}%

Refreshes ({n})
  • {slug} ({cluster}) — {what was added}

New articles ({n})
  • {slug} — target "{term}" — published, indexing requested

Internal links ({n})
  • {links added or rerouted}

Killed / merged ({n})
  • {slug} → {redirect target}, {reason}

Parked — needs you ({n})
  • {slug} — {reason}

Rank movers (7d)
  • "{term}" {old} → {new}

Conversions (7d)
  • {slug} — {n}

Circuit breaker: {OK | PAUSED — reason}
Revert any item by replying with its slug.
```

Make Fridays denser: cluster-level rollup, what shipped against what actually
moved, and the two or three decisions that need a human this week.

## State

Kept in `state/`:

- `published-index.json` — one row per live page: slug, target term, cluster,
  publish date, last refresh, current rank, CTR, impressions, conversions,
  content hash, status. The agent's source of truth. Read at THINK, written at
  PUBLISH.
- `circuit-breaker.json` — health, deindex count, paused, reason.
- `kill-switch.json` — presence means stop.
- `review-{date}.json` — cached pulls, so re-runs are free.

If `published-index.json` doesn't exist, bootstrap it from your top-pages export
on first run.

## Guardrails

- **Never publish straight to production.** Staging, recheck, then promote. If
  your CMS has no staging concept, use the `manual` adapter — the agent produces
  the patch and stops.
- **Never auto-deindex or auto-redirect without the 301 target resolved.** A
  noindex with no consolidation destination is lost traffic, not saved crawl
  budget.
- **Never force-publish past a failed sweep.** Two failures means park it.
- **Cap the blast radius before you trust it.** First fortnight: 1 CTR rewrite
  and 1 refresh per day, zero new articles. Unlock the caps once the digest has
  been boring for two weeks.

## What this does not do

- Does not write the articles itself — type 4 delegates.
- Does not measure long-term outcome. Ship a fix, then measure it at +14, +30 and
  +60 days with something that owns that job. A loop with no measurement is a
  loop that gets faster at being wrong.
- Does not do off-page. No link building, no digital PR, no outreach.
- Does not decide strategy. Type 7 exists precisely because some findings are a
  human's call, and an agent that quietly picks one is worse than one that stops.

## First run

1. Fill in `config.yml`. Set at least one cluster.
2. Confirm the CMS adapter can read the project and write to staging.
3. Bootstrap `published-index.json`.
4. Run REVIEW → THINK. **Stop there and read the classification.** If the action
   types look wrong, the thresholds are wrong for your site — tune before you let
   it write anything.
5. Cap at 1 rewrite + 1 refresh. Run the full loop.
6. Watch for two weeks before unlocking.
