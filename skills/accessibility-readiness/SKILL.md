---
name: accessibility-readiness
description: Check whether a B2B SaaS website is fit to launch on accessibility, and say which failures will cost you a deal. Walks the conversion path with a keyboard, checks contrast at the size text actually renders, audits the pages everyone forgets, and separates the things that block a procurement review from the things that are hygiene. Runs against a public URL with no project access, or deeper with the design file. Use when the user says "is this site accessible", "WCAG check", "accessibility audit", "will this pass a procurement review", "we've been sent an accessibility questionnaire", or before any launch.
category: Launch
tags: [accessibility, wcag, launch, b2b-saas]
tools:
works_with: framer, webflow, wordpress, squarespace
tools_optional: figma
---

# Accessibility Readiness

On a B2B SaaS site, accessibility is a sales gate before it is an ethics
question. Enterprise procurement asks for a VPAT. Public sector RFPs make WCAG
AA a stated requirement and score you against it. The European Accessibility Act
applies from June 2025. A marketing site that fails is a marketing site that
loses bids it never hears about.

This checks whether yours would survive that, and grades findings by what they
actually cost you rather than by how many there are.

**This skill reports. It changes nothing.**

## Two modes

**Buyer mode** needs a URL and nothing else. Point it at a live or staging site
and it works from rendered HTML. Everything below runs in this mode.

**Builder mode** adds the design file. It catches the same failures one step
earlier, where a token is wrong rather than a page, so the fix is one change
instead of forty.

## What generic checkers miss, and this doesn't

Automated scanners catch roughly a third of WCAG failures and report the easy
third. These are the ones that matter on a SaaS site and don't show up in a
Lighthouse score.

### Contrast at the size it actually renders

A colour is not accessible or inaccessible. A colour at a size is.

The same orange that passes on a 16px paragraph fails on a 12px badge, and 12px
badges are where SaaS sites put status pills, table meta and form hints. Check
the computed font size and weight of each text node against its actual
background, not the swatch in the palette.

Report the measured ratio, the threshold it needed, and a hex that would pass at
that size while staying recognisably the same colour.

```
BLOCK  Pricing / plan badge      #F59E0B on #FFFFFF at 12px  =  2.47:1   needs 4.5:1
       #B45309 gives 4.81:1 and reads as the same amber
```

Large text is 18.66px bold or 24px regular and up, and only then does 3:1 apply.
Most sites claiming large-text exemption are wrong about it.

### The keyboard path to the demo

Do not report "keyboard navigable" as a boolean. Walk the route that makes
money, tab by tab, and say where it breaks:

home → nav → pricing → plan CTA → demo form → every field → submit

If a keyboard user cannot book a demo, nothing else on the report matters. Check
that focus is always visible, that the order follows the visual order, that the
cookie banner does not trap focus before anything else can be reached, and that
custom dropdowns, tabs and accordions respond to Enter, Space, Escape and arrows
rather than click alone.

Focus states are the most common outright miss on a designed site, because
designers remove the default outline and never replace it. A removed outline
with nothing in its place is a block, not a note.

### The pages nobody looks at

Marketing pages get designed. Everything else gets generated.

Check the privacy policy, terms, cookie policy, blog post template, blog
captions, 404, search results and any gated thank-you page. These routinely fail
on contrast and heading order while the homepage passes, and they are the pages
a procurement reviewer opens first because they are the ones with the legal text
in them.

### Hidden content, hidden the wrong way

`display: none` and `visibility: hidden` remove content from screen readers and
from crawlers together, so an accessibility mistake here is also an SEO one.
Content that should be present but not visible needs a visually-hidden pattern
that keeps it in the accessibility tree.

Flag anything hidden behind a tab, accordion or "read more" that is
unreachable by keyboard, and anything that exists only to be read by a crawler.

### Motion

SaaS sites animate. Scroll-triggered reveals, parallax heroes, autoplaying
background loops, number counters.

Check `prefers-reduced-motion` is respected. If it isn't, someone with a
vestibular disorder gets a hostile page and you will never hear about it. Also
check autoplaying video is muted and stoppable, and that anything flashing stays
under three flashes a second.

### Forms

The demo request form is the conversion. Check every field has a real label and
not just a placeholder, that required is conveyed in text and not by colour or an
asterisk alone, that errors name the field and say what to do, that errors are
announced rather than only shown, and that `autocomplete` is set on name, email
and company so people using autofill are not retyping.

### Affordance and link text

Pointer cursor belongs on links and controls only. Putting it on a card or a
heading tells people something is interactive when it isn't.

Collect every link's accessible name across the site. If "Learn more" appears
eleven times with eleven destinations, the screen reader user gets a list of
eleven identical links. Report the duplicates with their targets.

### The structural basics, checked properly

One H1 per page. No skipped heading levels. A skip link that actually moves
focus. `lang` on the html element. Landmarks that mean something: one `main`,
`nav` labelled if there are several, `footer` present. Alt text that describes
purpose rather than filename, and empty `alt=""` on decoration.

Zoom to 200% and reflow at 320px without horizontal scrolling or clipped
content. Pricing tables are where this usually fails.

## Grading

Three tiers, and the line is consequence, not severity in the spec.

| | Meaning |
|---|---|
| **BLOCK** | Would fail a procurement review, or stops someone completing the conversion path. Removed focus states, keyboard traps, an unusable form, contrast failures on body copy or CTAs. |
| **WARN** | A real barrier that does not stop the sale. Contrast on secondary text, missing reduced-motion, duplicate link text, heading order on a template. |
| **NOTE** | Hygiene. Decorative alt, minor landmark labelling, cursor affordance. |

Do not grade everything BLOCK. A report where a third of items are blocking gets
one read and then gets ignored, and the genuine blockers get ignored with it.

## What to hand back

A per-page verdict, **READY / READY WITH NOTES / NOT READY**, and a blocking
list. Then, because this is a sales question as much as a build one, one
paragraph in plain language that a non-technical person can put in front of a
procurement reviewer: what standard was tested, what passed, what did not, and
what is being done about it.

Every finding carries the page, the element, the measured value, the threshold,
and the WCAG criterion. A finding a developer cannot locate is a finding that
does not get fixed.

Say what you could not reach. Pages behind auth, flows needing real data, and
anything requiring a screen reader to judge properly are outside what an
automated pass can claim. "No issues found" and "could not test" must never look
the same.

## What this does not do

- It does not make you compliant. Roughly a third of WCAG is machine-checkable;
  the rest needs a person, and the parts that need a person are the parts
  disabled users actually notice.
- It does not fix anything. Findings go to whoever owns the design system, and
  most of them are one token or one component away from being fixed everywhere.
- It does not produce a VPAT. It tells you what a VPAT would have to admit.
