---
name: launch-preflight
description: Run the pre-launch checklist on a website and return a GO / NO-GO with blockers named and evidence attached. Covers redirects, DNS, analytics, forms and CRM integrations end to end, sitemap, robots, favicon, Open Graph, 404, password protection, staging URLs, indexing, CMS population and page-level SEO. Use when the user says "are we ready to launch", "pre-launch check", "go live checklist", "we're launching tomorrow", or "did we forget anything".
category: Launch
tags: [launch, checklist, qa]
tools: 
works_with: framer, webflow, wordpress, squarespace, shopify
---

# Launch Preflight

Launch should be a checklist, not a memory exercise. Every item here is
something that has gone wrong on a real launch, usually the one where everybody
was sure it was fine.

Verify by observation. A check that reports "configured" because a setting exists
is not a check — every item below has an evidence field, and it must contain
something you actually saw.

## The checks

### Redirects — the one that costs traffic

Every old URL must resolve to the **intended** page. Not the homepage.

A bulk redirect to `/` is the most common launch mistake and the most expensive,
because it looks like it worked. The site is up, nothing 404s, and the rankings
quietly go to zero.

- Pull the old URL list from the previous sitemap, analytics, or a crawl taken
  before launch. If no such list exists, that is a **BLOCK** — you cannot verify
  redirects against a set you never captured.
- Follow every redirect and record the final status and destination.
- **BLOCK** on: any old URL landing on `/` that was not intended to,
  any chain longer than one hop, any redirect loop, any 404.
- Record the actual chain, not "redirect configured".

### DNS and hosting

- A and CNAME records resolving to the right target, from an external resolver
  rather than a cached local one
- `www` and apex both resolve, and one canonically redirects to the other
- TLS valid, not expiring within 30 days, and covering every hostname in use
- HSTS present if the project called for it

### Analytics and tracking

- GA4 (or equivalent) firing on a real pageview — verify a hit was received, not
  that the tag is present in the source
- Consent banner behaving: nothing non-essential fires before consent
- Conversion events firing on the actual events, tested by performing them
- Any tag manager container **published**, not just saved

### Forms and integrations — end to end

Submit every form. Actually submit it.

- The submission arrives in the CRM or inbox it is supposed to reach
- Autoresponders send, and are not still addressed "Hi {{firstname}}"
- Notification recipients are the client's addresses, not the agency's
- File uploads work if present
- Spam protection is on

A form that "looks wired up" is the second most common launch failure. **BLOCK**
if any form has not been submitted end to end and the arrival confirmed.

### Indexing and discovery

- Password protection removed
- `robots.txt` present and not blocking the site — check it in production, since
  staging robots files have shipped to production more than once
- No `noindex` left on any page that should be indexed
- `sitemap.xml` present, reachable, listing real URLs, referenced from robots
- Canonicals pointing at production URLs, not staging
- Favicon present at every required size
- Open Graph and Twitter card tags present, with images that resolve and render
- Custom 404 page exists and is actually served for a missing path

### Environment

- No staging or preview URLs anywhere in content, links, canonicals, CMS records,
  schema or `srcset`. Grep the rendered HTML for the staging hostname — this
  catches what clicking around does not.
- No lorem, no placeholder images, no `TODO`
- Console clean of errors on every template
- Environment variables and API keys pointing at production

### Content and SEO

- CMS populated — no empty collections behind a live template
- Every page has a title and meta description, within length limits
- One `h1` per page
- Internal links resolve
- Organisation schema present and valid

## Core rule

**No blocker gets downgraded to a warning at six o'clock.**

The list is worth having precisely because it is inconvenient on the evening
before a launch. If the client wants to ship with a blocker open, that is a
legitimate decision — record it as a blocker that was consciously accepted, with
a name against it, and ship. What must not happen is the blocker becoming a
warning so the report can say GO.

## The three columns

| AUTOMATE | SUGGEST | HUMAN |
|---|---|---|
| Every check above | Fix for each failure | Whether to launch with an open blocker |
| Redirect chain resolution | Redirect target where ambiguous | Accepting a documented exception |
| Evidence capture | — | Sign-off |

This skill makes no changes to the site. It produces the record.

## Output

A verdict, blockers first, evidence attached:

```
LAUNCH PREFLIGHT — example.com
                                                    NO-GO
2 blockers, 3 warnings, 41 passed

BLOCK  Redirects        14 of 212 old URLs → / (unintended)
                        evidence: /old/pricing → 301 → /  (expected /pricing)
                        + 13 more, listed below

BLOCK  Forms            /contact submitted 14:32 — no CRM record after 10 min
                        evidence: submission id 8831, HubSpot search returned 0

WARN   OG image         /about og:image 404s
                        evidence: https://example.com/og/about.png → 404

WARN   Meta             6 pages missing a meta description
WARN   Console          TypeError on /pricing — reading 'map' of undefined

PASS   DNS · TLS · sitemap · robots · canonicals · favicon · 404 · staging refs
       · GA4 · consent · CMS population · h1 · internal links · schema
```

Every non-pass line carries evidence. Nothing in the report may say "checked
manually" — if it could not be verified, it is UNKNOWN, and UNKNOWN is not PASS.

Close with the receipt: what was checked, what could not be reached, and who
accepted any open blocker.

## Success test

The report is the record of go-live, and nothing on it says "checked manually".

Measured properly: zero post-launch incidents in a category this list covers. The
first time one happens, the missing check gets added here.
