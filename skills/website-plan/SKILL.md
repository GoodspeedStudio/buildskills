---
name: website-plan
description: Turn a filled-in brand and website questionnaire into a plan you can build from, and surface the contradictions in it before anyone opens Figma. Reads the answers, names the positioning, sizes the scope against the deadline, flags what is missing, and produces the page list, the CMS shape and the risks. Use when the user says "plan this website", "we've got the questionnaire back", "turn this brief into a plan", "scope this site", or is starting a website project for a B2B SaaS client.
category: Plan
tags: [planning, discovery, scope, b2b-saas]
mode: makes
tools:
works_with: any platform, framer, webflow, wordpress, squarespace, shopify
---

# Website Plan

Most website projects go wrong before anyone designs anything. The answers were
collected, filed, and never reconciled. Nobody noticed that the five words and
the three reference sites describe two different companies, or that eleven pages
were requested against a four-week deadline, or that the existing site has 200
ranking URLs and nobody has said what happens to them.

This reads the answers and produces the plan. More usefully, it names what the
answers contradict, because that argument is cheaper now than in design review.

**This skill makes an artefact.** It does not touch your site.

## Input

A completed [questionnaire.md](questionnaire.md). Partial is fine and normal;
gaps are findings, not blockers.

If nothing has been filled in, work through it in conversation instead. Ask in
the questionnaire's order, two or three questions at a time, and never invent an
answer to keep moving. An assumed answer that survives to build is worse than an
open question, because nobody knows it was assumed.

## What to produce

### 1. Positioning, in the client's own words

From Q1–Q12. Three lines:

- **Category.** What a stranger would say this company is.
- **Promise.** What it claims that competitors can't.
- **Proof.** Why anyone should believe it.

Then the one most intakes skip, from Q4: **what this brand is not.** Write it as
a list of things the site will therefore not do. This is the most useful output
on the page, because it settles arguments later. "Not a consultancy" means no
team-photo hero. "Not enterprise-first" means pricing stays public.

Where Q2's five words and Q16's reference sites point in different directions,
say so plainly and ask which wins. They disagree more often than not, and
whoever notices first saves a fortnight.

### 2. The page list, and what each page is for

From Q20–Q23, Q27, Q31.

Take the requested pages and give each one a job and a single call to action. A
page with two CTAs has none. If the primary goal from Q20 is "book a call", then
every page either leads there or is explaining why not.

Separate what is a page from what is a CMS entry, and say which collections
exist. Get this wrong and it becomes the cleanup someone pays for later:
solution pages that should have been one template, static content living in a
collection, or a collection with three entries that should have been three
pages.

Flag pages nobody asked for but the goal requires. If the CTA is "book a call"
and there is no pricing page, discovery calls will be spent on questions a page
could have answered.

### 3. Scope against the deadline

From Q21, Q22, Q34.

Count the pages, the templates, the functionality in Q22 and the content that
does not exist yet. Compare it to the deadline. If it does not fit, say what
comes out, and offer the cut in the client's terms: which pages could ship in
phase two without hurting the goal in Q20.

Content is the thing that slips. If Q19 says photography needs sourcing and
nobody owns it, that is a dependency with a name missing, and it will be the
reason launch moves.

### 4. Risks, named with owners

Anything that will cost money or time later:

- **An existing site with no answer to Q15.** Nobody has said which URLs must
  survive. Hand this to `migration-map` before design starts, not after build.
- **A CMS in Q23 with no answer to Q31.** Someone is going to have to edit this,
  and if nobody has been named, the answer defaults to you, forever.
- **Accessibility needs in Q28, or a public sector or enterprise buyer in Q8.**
  That is a procurement requirement, not a nice-to-have. Route to
  `accessibility-readiness` at design, not at launch.
- **Multiple languages in Q24.** This multiplies the CMS, the URL structure and
  the QA, and is routinely priced as if it doesn't.
- **Tracking in Q29–Q30 with no defined conversion.** If the primary CTA is not
  wired to something countable, nobody will be able to say whether the site
  worked.
- **Sign-off in Q33 naming more than two people, or naming someone who has not
  been in any conversation.** Late-arriving stakeholders are the most common
  cause of a redesign of the redesign.

### 5. What to do next, in order

A short sequence with the dependencies visible. Typically: positioning, then
structure, then style direction, then page-level work, with migration running
alongside from the start rather than at the end.

## Reading the answers properly

**Q4 and Q17 are the highest-value answers in the document.** What a client
doesn't want is specific and true. What they do want is usually borrowed from a
site they admire. Weight the negatives.

**Q16 needs decoding, not quoting.** A client saying they like a site is not
saying they like all of it. Name the specific attribute: the type contrast, the
restraint, the density, the motion. "They like Linear" is not a design
direction; "they like that Linear's homepage is mostly text and moves slowly"
is.

**Q13 is a warning, not a compliment.** Whatever the current site does well is
the thing a rebuild is most likely to break, and it is usually something nobody
designed on purpose.

**Q6 and Q7 change the architecture.** A company launching a second product in
nine months needs a structure that survives it. Building the site the company is
today, when they have told you who they are becoming, is a rebuild booked in
advance.

## What to hand back

One document, short enough to read in a meeting. Positioning, page list with
jobs, scope verdict against the deadline, risks with owners, and the sequence.

Every unanswered question listed explicitly, with what it blocks. An unanswered
question that nobody notices becomes an assumption, and assumptions are found
in build.

Say what you inferred and what you were told. These must never look the same.

## What this does not do

- It does not write the copy, design the pages or pick the colours. It settles
  what those should be trying to do.
- It does not price the work. It sizes it, which is the input to pricing.
- It does not decide anything the client hasn't. Where the answers conflict, it
  surfaces the conflict and asks. A plan that quietly picks a side is a plan
  somebody disowns in review.
