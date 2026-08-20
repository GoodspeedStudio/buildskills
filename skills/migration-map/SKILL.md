---
name: migration-map
description: Work out what has to survive a website rebuild, and produce the redirect map that makes it survive. Crawls the old site, finds which URLs actually earn traffic and links, matches each one to its destination on the new site, and flags the ones with nowhere to go. Prevents the launch where every old URL redirects to the homepage and the traffic never comes back. Use when the user says "we're rebuilding the site", "what happens to the old URLs", "redirect map", "will we lose rankings", or before any relaunch of an existing site.
category: Plan
tags: [migration, redirects, seo, relaunch]
mode: makes
tools:
works_with: framer, webflow, wordpress, squarespace, shopify
tools_optional: search-console, ahrefs
---

# Migration Map

The most expensive thing a rebuild can do is lose the traffic the old site had.
It usually happens the same way: the redirects are left to the last week,
somebody maps everything to the homepage because it is quick and technically a
redirect, and three months later organic is down forty percent and nobody can
point at the day it happened.

A redirect to the homepage is a soft 404. Search engines treat it as a page that
no longer exists, and it takes the link equity with it.

This produces the map, at the start of the project, when there is still time to
design pages for the URLs that matter.

**This skill makes an artefact.** It does not apply redirects.

## When to run it

At planning, not at launch. The map has to influence the page list, because
sometimes the correct answer is that the new site needs a page it wasn't going
to have. Discovering that in launch week means either losing the traffic or
building a page in a hurry.

## Input

The old site's URL. Nothing else is required.

With Search Console or a backlink tool connected it gets considerably better,
because it can tell the difference between a URL that exists and a URL that
matters. Without them, treat every indexed URL as equally important, and say
that you did.

## Step 1: Inventory what exists

Crawl the old site and collect every URL that returns 200. Add the sitemap, and
anything already in the existing redirect rules, because a chain that already
exists will get longer after the rebuild.

Include what a crawl misses: paginated archives, tag and category pages, old
campaign landing pages, PDFs, and anything only reachable from an email footer.

## Step 2: Rank by what would actually be lost

Not every URL deserves a redirect, and a map with 4,000 rules nobody reviewed is
its own risk.

For each URL gather whatever is available:

- Clicks and impressions over the last twelve months, not the last month.
  Seasonal pages look dead in the wrong quarter.
- Referring domains. A page with one good external link may be worth more than a
  page with a hundred visits.
- Internal links pointing at it.
- Whether it converts. A page with fifty visits that produces demos outranks a
  blog post with five thousand that produces nothing.

Twelve months matters. A page that got two thousand visits last November and
none since is not dead, it is annual.

Sort into four buckets:

| Bucket | Rule |
|---|---|
| **Must survive** | Has traffic, links, or conversions. Every one of these needs a real destination. |
| **Should survive** | Some signal, no strong one. Redirect to the closest match. |
| **Can retire** | No traffic, no links, no conversions, no purpose. Let it 410 or redirect to its parent. |
| **Must not survive** | Duplicates, staging leaks, thin tag pages, parameter variants. Retiring these is the point, not a cost. |

Say how many URLs are in each bucket. "212 URLs, 34 must survive" is a plan.
"212 URLs" is a problem.

## Step 3: Match each one to a destination

For every URL in the first two buckets, name the new URL it becomes.

The test is intent, not topic. The destination has to answer the question that
brought someone to the old page. A pricing page redirecting to a features page
is topically close and useless to the person who wanted the price.

Three outcomes:

- **Direct match.** The new site has the equivalent page. Map it.
- **Merged.** Several old pages become one. Map them all to it, and check the
  new page actually covers what all of them covered, or the merge loses the
  rankings of the ones it doesn't.
- **Orphan.** Nothing on the new site answers it. **This is the finding worth
  running this early for.** Either the new site needs a page it wasn't going to
  have, or the traffic is being written off on purpose. Both are decisions;
  neither should happen by accident.

## Step 4: The map

A table, ordered by what would be lost first:

```
old path                    →  new path                  type  why
/pricing-2023               →  /pricing                  301   1,240 clicks/12mo
/blog/what-is-orchestration →  /blog/ai-orchestration     301   18 referring domains
/solutions/finance          →  /solutions/financial-svcs  301   converts, 6 demos
/blog/2021-roadmap          →  (410)                      gone  no traffic, no links
/features/legacy-sync       →  ORPHAN                     —     900 clicks, no destination
```

Rules that hold every time:

- **One hop.** Old to new directly. Never old to intermediate to new. Check for
  chains created by redirects that already exist.
- **301, not 302,** unless the change is genuinely temporary.
- **Trailing slashes and casing** resolved consistently, or half the map silently
  misses.
- **Never bulk-redirect to the homepage.** If there is no destination, it is an
  orphan and it needs a decision, not a shortcut.

## Step 5: What to check after launch

Hand over the short list: confirm every mapped URL returns a single 301 to a
200, submit the new sitemap, watch Search Console coverage for spikes in "not
found" and "redirect error" for a fortnight, and compare clicks per URL against
the pre-launch baseline at thirty days.

Capture that baseline **before** launch. Afterwards is too late to know what
normal was.

## Guardrails

- Never apply redirects. This produces the map; a human reviews it and the
  platform implements it.
- Never map to the homepage as a fallback.
- Never retire a URL with referring domains without saying so explicitly.
- Report what you could not crawl. Pages behind auth, JavaScript-only routes and
  anything the sitemap omits are gaps in the map, and a gap you know about is
  survivable.

## What this does not do

- It does not implement anything. `launch-preflight` checks the redirects
  actually work once someone has built them.
- It does not recover traffic already lost. If the rebuild has shipped and the
  redirects went to the homepage, this maps what should have happened, which is
  still the fastest route back.
