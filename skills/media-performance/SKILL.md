---
name: media-performance
description: Stop oversized or unsuitable images and video reaching production. Checks file size, dimensions, format appropriateness, raster icons that should be SVG, video encoding and background-video rules, duplicates, unused assets and mobile suitability. Returns pass / warn / fail per asset with the recommended action. Use when the user says "check the images", "why is this page heavy", "media audit", "are these assets too big", "optimise the media", or before any launch.
category: Build
tags: [performance, images, video]
tools: 
works_with: framer, webflow, wordpress, squarespace
---

# Media Performance

Media is the most common cause of a slow page and the easiest to fix, which is a
bad combination — easy problems get deferred. By the time it surfaces in a
Lighthouse score, the assets are placed, the CMS is populated, and fixing it is a
day of work instead of a conversation before anyone placed anything.

Run this **during the build**, not only at QA.

## Why this is a skill and not part of QA

It is a fixed set of thresholds against a known set of conditions — the textbook
case for the cheapest form. Folding it into a QA agent makes it fire once, at the
end, which is exactly when it is least useful. Keep it separate so it can run
whenever an asset is added.

QA can invoke it and report its output. That is different from owning it.

## Thresholds

These are defaults. Override them per project and record the override — an
unrecorded threshold change is indistinguishable from a skill that does not work.

### Images

| Check | Warn | Fail |
|---|---|---|
| File size | > 1 MB | > 2 MB |
| Pixel dimensions | > 2× displayed size | > 3× displayed size |
| Format: photographic | PNG where WebP/AVIF would do | — |
| Format: icon or logo | raster under 512px | any raster icon with a vector source |
| Colour profile | CMYK | — |

**Displayed size matters more than absolute size.** A 3000px-wide hero on a
1440px container is wasteful; a 3000px-wide zoomable product shot is correct.
Check against where it is actually placed, and if you cannot determine placement,
say so rather than guessing.

**Icons.** An SVG icon is smaller, sharper at every density, and recolourable in
CSS. A raster icon is none of those. If a vector source exists, a raster icon is
a fail, not a warning.

### Video

| Check | Rule |
|---|---|
| Hosting | Embed (Mux, Vimeo, YouTube) rather than a direct upload |
| Background video | Must be muted, looped, and `playsinline` |
| Background video weight | Hard ceiling — 5 MB, and shorter than 20s |
| Frame rate | 30fps is enough for background and UI video; 60 only where motion demands it |
| Dimensions | Never larger than the container's 2× |
| Mobile | A background video that autoplays on mobile is a fail unless it was a deliberate, recorded decision |
| Poster frame | Required on every video |

A direct-uploaded MP4 is the single heaviest thing most sites ship. Where the
platform supports an embed, an upload needs a stated reason.

### Hygiene

- **Duplicates** — the same asset uploaded more than once, byte-identical or
  visually identical at different compressions. Report both paths.
- **Unused** — uploaded and referenced nowhere. Report; do not delete.
- **Missing alt text** — report it here too, even though accessibility QA also
  catches it. Cheap to fix while you are already looking at the asset.

## Core rule

**Nothing above the agreed threshold reaches production without an explicit,
recorded exception.**

An exception is fine. An exception nobody wrote down is how the threshold stops
meaning anything, one asset at a time.

## The three columns

| AUTOMATE | SUGGEST | HUMAN |
|---|---|---|
| Every measurement above | Recommended format and target size | Whether a hero image is worth its weight |
| Duplicate and unused detection | Which duplicate to keep | Approving an over-threshold exception |
| Format appropriateness | Compression settings | Deleting anything |

This skill never deletes an asset and never re-encodes one in place.

## Output

Per asset, with the action attached:

```
FAIL   /hero-desktop.png        4.2 MB   3840×2160   displayed 1440
       → export at 2880 wide, convert to WebP. Est. 380 KB.

FAIL   /icons/arrow.png         14 KB    48×48
       → vector source exists at Icons/arrow. Replace with SVG.

WARN   /team/anna.jpg           1.4 MB   2400×2400   displayed 400
       → export at 800. Est. 90 KB.

WARN   /bg-loop.mp4             4.1 MB   12s
       → within ceiling but direct-uploaded. Move to an embed.

PASS   /logo.svg                3 KB     vector

NOTE   /hero-desktop-v2.png     4.2 MB   duplicate of /hero-desktop.png
NOTE   /old-team.jpg            820 KB   uploaded, referenced nowhere
```

Close with the totals: assets checked, total weight, projected weight after the
recommended actions, and the count of fails. The projected saving is the number
that gets the work approved — always include it.

## Success test

No production media above the agreed threshold without an explicit, recorded
exception.

Measured properly: total page weight at launch, and the count of exceptions
carrying a written reason. Zero unexplained over-threshold assets.
