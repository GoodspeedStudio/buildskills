---
name: seo-decay-monitor
description: Find the pages on a site that are losing organic traffic, and say why. Compares the last 30 days of Search Console data against the previous 30 for every ranking page, then diagnoses the cause — algorithm loss, intent shift, seasonal dip, retired topic, or a competitor taking the position — and returns the recommended response for each. Purely diagnostic; changes nothing. Use when the user says "what's losing traffic", "check for decaying pages", "why did this page drop", "decay report", or before planning a content refresh cycle.
category: Grow
tags: [seo, search-console, diagnostics]
tools: search-console
---

# SEO Decay Monitor

Pages that ranked do not stay ranked. The index shifts, intent evolves,
competitors update, and the article that carried a third of your organic traffic
in March quietly stops. The failure mode is not dramatic — nothing breaks, a
number just gets smaller, and nobody is looking at that number.

This finds the pages that are sliding and, more usefully, tells you which ones
are worth doing anything about. Three of the five diagnoses below resolve to
"leave it alone".

**This skill reports. It changes nothing.**

## Inputs

- Search Console access for the property. That's the whole hard requirement.
- Optional: keyword volume history — without it, seasonal and retired-topic
  cannot be distinguished from genuine loss, and both get reported as
  `undiagnosed` rather than guessed at.
- Optional: a rank tracker or SERP snapshot, for competitive loss.
- Optional: a scope filter (a path prefix, a cluster, a list of URLs). Defaults
  to every page with traffic.

## Step 1 — pull the comparison

For every URL in scope, pull clicks, impressions, CTR and average position for
the last 30 days and the 30 before that. Compute the delta on each.

Use complete days only. A window that includes today compares a partial day
against a full one and manufactures a decline on every page in the report.

## Step 2 — flag candidates

Flag a page when **any** of:

- clicks down > 20%
- impressions down > 30%
- average position down > 3 places

**and** it had ≥ 50 clicks in the baseline period.

That floor is the most important line in this skill. Below it, a page moving from
4 clicks to 1 is a 75% decline and also completely meaningless. A decay report
full of noise gets read once.

## Step 3 — diagnose the cause

Position and CTR moving differently is what separates these. Work through in
order.

**Algorithm loss** — position dropped, query volume steady.
Rank fell while demand for the term did not. Something outranked you or a core
update reweighted the SERP.
→ **Refresh.** Relevance and freshness signals, additively.

**Intent shift** — position roughly held, CTR collapsed > 30%.
You still rank; people stop clicking. The queries reaching the page have changed
shape and the title no longer answers them. Check whether new query patterns are
appearing that the page doesn't address.
→ **Rewrite the title, meta and opening.** Not the whole page.

**Seasonal** — query volume itself fell ≥ 25% over the same window.
The page didn't lose; the demand went somewhere for a while.
→ **Nothing.** Note it and move on. Requires volume evidence — never infer this
from the shape of the curve or from what month it is.

**Retired topic** — volume trending toward zero across 6+ months.
A deprecated tool, a superseded framework, a product that no longer exists.
→ **Consolidate.** 301 into the nearest evergreen page. Deindex only if there is
genuinely nothing to merge into.

**Competitive loss** — a domain in the top 3 that wasn't there 60 days ago.
Someone published something better, or acquired the links to outrank you with
something worse.
→ **Read their page before deciding anything.** Match the angle or pick a
different one. This is the diagnosis most likely to justify a rebuild rather than
a refresh, and the one most likely to be a waste of a week if you skip the
reading.

If the evidence for a diagnosis isn't there — most often because volume history
isn't available — return `undiagnosed` with the raw deltas attached. Say what you
couldn't reach. An honest gap is more useful than a confident guess.

## Step 4 — grade the response

| Diagnosis | Response | Grade |
|---|---|---|
| Algorithm loss | Refresh — add missing terms, freshness | **Reversible.** Do it. |
| Intent shift | Rewrite title, meta, intro | **Reversible.** Do it. |
| Seasonal | None | Log only |
| Retired topic | 301 consolidate, or deindex | **Structural. Human decision.** |
| Competitive loss | Rebuild against their angle | **Structural. Human decision.** |
| Undiagnosed | Get the missing data | Log only |

The line is whether a mistake costs you an afternoon or costs you a URL. Title
rewrites are recoverable in a minute. Redirects and deindexing are not, and
neither should ever happen automatically.

## Step 5 — output

```json
{
  "scan_date": "2026-08-20",
  "window": "30d vs previous 30d",
  "pages_checked": 142,
  "pages_flagged": 8,
  "sources_unavailable": ["keyword volume history"],
  "findings": [
    {
      "url": "/blog/some-page",
      "clicks_current": 28,
      "clicks_baseline": 87,
      "delta_pct": -68,
      "position_current": 11.2,
      "position_baseline": 4.1,
      "diagnosis": "algorithm-loss",
      "evidence": "Position 4.1 → 11.2; query volume flat at 880/mo",
      "response": "refresh",
      "grade": "reversible"
    }
  ]
}
```

Every finding carries its evidence. A diagnosis you can't check is a diagnosis
you shouldn't act on.

## Guardrails

- Never deindex or redirect anything. Both are human decisions, every time.
- Never assert seasonality without volume evidence.
- Cross-reference known core update dates. A cliff on the same day as an
  announced update is a different conversation from a slow four-week slide, and
  the response differs.
- Report what you couldn't reach. "No decay found" and "couldn't read the
  property" must never look the same.

## What this does not do

- Doesn't fix anything. Hand the findings to a refresh or rewrite skill.
- Doesn't judge the competitor's content quality — it tells you someone new is
  outranking you, then you go and read it.
- Doesn't forecast. It reports what already happened.
