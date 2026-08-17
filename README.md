# buildskills

Agent skills for the design-to-production side of building websites and apps.

There are good skill libraries for demand — conversion, copy, SEO, ads,
analytics. There isn't one for the other half: taking a design file and getting
it shipped without the usual tax. Figma files that were never fit to send. Token
sets that quietly grow a duplicate. A 4MB hero nobody measured. A launch where
212 old URLs all redirect to the homepage.

These are the checks that catch those, written as skills your coding agent can
run.

## The skills

| Skill | What it does |
|---|---|
| [figma-readiness](skills/figma-readiness) | Is this Figma file structurally fit to build from? Per-page READY / NOT READY with a blocking list. |
| [design-system-translator](skills/design-system-translator) | Map a client's Figma variables onto the tokens you already have, instead of growing a second set beside them. |
| [media-performance](skills/media-performance) | Catch oversized images, raster icons and uploaded video during the build, not in a Lighthouse score. |
| [launch-preflight](skills/launch-preflight) | GO / NO-GO before go-live, with evidence attached to every check. |
| [framer-seo-fixer](skills/framer-seo-fixer) | Apply on-page SEO fixes directly to a Framer project. Eleven fix patterns, three tiers. |

All of them read [CONTEXT.md](CONTEXT.md), which holds the discipline they share.

## Install

With the [skills CLI](https://github.com/obra/superpowers):

```bash
npx skills add GoodspeedStudio/buildskills
```

Or clone the ones you want:

```bash
git clone https://github.com/GoodspeedStudio/buildskills.git
cp -r buildskills/skills/figma-readiness ~/.claude/skills/
```

Works with Claude Code, Cursor, Windsurf, and anything else supporting the Agent
Skills spec.

## Use

Ask your agent in plain language. The skills self-trigger:

```
is this Figma file ready to build?
```

```
check the images on this page
```

```
are we ready to launch tomorrow?
```

```
map these Figma variables onto our tokens
```

`figma-readiness` and `design-system-translator` use the Figma MCP server.
`framer-seo-fixer` uses `@framer/agent`. The rest need nothing beyond your agent.

## The discipline

Four rules run through all of these, and they are the reason they're worth
installing rather than pasting a checklist into a prompt.

**Report, never rewrite.** Finding a problem and fixing it are different jobs
with different risk profiles. These skills find. Only `framer-seo-fixer` edits,
and it says so, on staging, with a tier policy.

**Grade by consequence.** BLOCK means the next step will guess, fail, or have to
be redone. WARN means it'll work but worse. NOTE is hygiene. A checker that
grades everything BLOCK gets ignored by the second project.

**Never downgrade a blocker because it's late.** If someone wants to ship with an
open blocker, that's a real decision — record it as accepted, with a name against
it, and ship. What breaks the list is a blocker quietly becoming a warning so the
report can say GO.

**Every skill owes you a receipt.** What it checked, what it couldn't reach, what
it found, and every judgement call it deferred. "No issues found" and "couldn't
read the file" must never look the same.

## What's deliberately not here

The routing tree in [CONTEXT.md](CONTEXT.md#1-choose-the-smallest-form) asks:
*would the answer be the same on every project?* Everything in this repo answers
yes — fixed rules, fixed thresholds, known conditions. That's why it's shareable.

The capabilities that answer *no* — the ones needing client context, a component
library, project history, brand judgement — aren't here. Not because they're
secret, but because a published version would be a worse version. A component
reuse agent that doesn't know your components is a search engine with no index.

So: the diagnosis is here. The translation isn't. That's the honest line, and
it's roughly where the value sits anyway — knowing a Figma file is broken is not
the same as being able to translate it.

## Contributing

Issues and PRs welcome. Bias toward:

- More checks that come from a real launch that went wrong
- Better severity calls — the BLOCK/WARN line is the hard part
- Thresholds that adapt to the project rather than assuming defaults

New skills should follow the shape in
[CONTEXT.md](CONTEXT.md#writing-a-new-skill-for-this-repo).

## Who made this

Built and maintained by [Goodspeed](https://goodspeed.studio) — an AI product
development agency in London. We build AI products, web apps, automations and
marketing sites, and these are the checks we run on our own work.

If you'd rather someone else did the build: [get in
touch](https://goodspeed.studio/contact). If you'd rather not, the repo is MIT
and that's genuinely fine.

Also worth your time: [marketingskills](https://github.com/coreyhaines31/marketingskills)
by Corey Haines, which does this properly for the demand side.

## License

MIT — see [LICENSE](LICENSE).
