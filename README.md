# buildskills

Agent skills for the design-to-production side of building websites and apps.

Every build breaks in the same few places. A Figma file that was never fit to
send. A second set of tokens nobody meant to create. A 4MB hero. A launch where
212 old URLs all point at the homepage. Then six months of slowly losing the
traffic you won.

None of it is hard. It's just nobody's job.

These are the checks and artefacts we use on our own work, written as skills your
agent can run on yours. Most of them report. Three produce something. Two write
to a live site, and say so in their first paragraph.

## The skills

| Skill | What it does |
|---|---|
| [website-plan](skills/website-plan) | Turn the questionnaire into a plan, and surface what the answers contradict before anyone opens Figma. |
| [migration-map](skills/migration-map) | What has to survive the rebuild, and the redirect map that makes it survive. |
| [style-tile](skills/style-tile) | Type, colour with contrast already checked, buttons and states, signed off before page design starts. |
| [figma-readiness](skills/figma-readiness) | Is this Figma file structurally fit to build from? Per-page READY / NOT READY with a blocking list. |
| [design-system-translator](skills/design-system-translator) | Map a client's Figma variables onto the tokens you already have, instead of growing a second set beside them. |
| [media-performance](skills/media-performance) | Catch oversized images, raster icons and uploaded video during the build, not in a Lighthouse score. |
| [launch-preflight](skills/launch-preflight) | GO / NO-GO before go-live, with evidence attached to every check. |
| [framer-seo-fixer](skills/framer-seo-fixer) | Apply on-page SEO fixes directly to a Framer project. Eleven fix patterns, three tiers. |
| [accessibility-readiness](skills/accessibility-readiness) | Would this B2B SaaS site survive a procurement review? Keyboard path to the demo, contrast at the size it renders, and the pages nobody looks at. |
| [seo-agent](skills/seo-agent) | The loop that runs after launch. Seven action types, a blocking safety chain, one digest a human reads. |
| [seo-decay-monitor](skills/seo-decay-monitor) | Which pages are losing organic traffic, and which of those are worth doing anything about. |

Browse them at **[goodspeed.studio/buildskills](https://goodspeed.studio/buildskills)**.

All of them read [CONTEXT.md](CONTEXT.md), which holds the discipline they share.

## Install

With the [skills CLI](https://github.com/vercel-labs/skills) (the [`skills` package on npm](https://www.npmjs.com/package/skills)):

```bash
npx skills add GoodspeedStudio/buildskills
```

To install for one agent without the prompt, add `-a` and its name, for example
`-a claude-code`, `-a codex`, `-a cursor` or `-a windsurf`. The CLI needs Node.js
22.20 or later.

In Claude Code, as a plugin marketplace:

```
/plugin marketplace add GoodspeedStudio/buildskills
/plugin install buildskills
```

Or clone the ones you want:

```bash
git clone https://github.com/GoodspeedStudio/buildskills.git
cp -r buildskills/skills/figma-readiness ~/.claude/skills/
```

Works with Claude Code, Codex, Cursor, Windsurf, and anything else supporting the
Agent Skills spec.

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

```
what's losing traffic?
```

```
do today's SEO work
```

`figma-readiness` and `design-system-translator` use the Figma MCP server.
`framer-seo-fixer` uses `@framer/agent`. `seo-decay-monitor` needs Search
Console. `seo-agent` needs Search Console plus a CMS adapter, and a filled-in
`config.yml` — see [config.example.yml](skills/seo-agent/config.example.yml).
The rest need nothing beyond your agent.

## The discipline

Four rules run through all of these, and they are the reason they're worth
installing rather than pasting a list of rules into a prompt.

**Report, never rewrite.** Finding a problem and fixing it are different jobs,
with different ways of going wrong. Six of these only look. Three make something
you can throw away. Two write to a live site, `framer-seo-fixer` and `seo-agent`,
and they tell you that in their first line, work on staging first, and say up
front what they'll do without asking. A skill that edits without saying so is
the one failure this library will not tolerate.

**Grade by consequence.** BLOCK means the next step will guess, fail, or have to
be redone. WARN means it'll work but worse. NOTE is hygiene. A checker that
grades everything BLOCK gets ignored by the second project.

**Never downgrade a blocker because it's late.** If someone wants to ship with an
open blocker, that's a real decision — record it as accepted, with a name against
it, and ship. What breaks the list is a blocker silently becoming a warning so the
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

`seo-agent` looks like an exception and isn't quite one. It is an agent by the
tree's own definition — several sources, several changes, a real loop. What makes
it publishable is that all of its project context lives in a config file you
write, not in the skill. The loop is fixed; the site it runs against is yours.
The version we run internally has our clusters, our thresholds and our
infrastructure in it, and that version is not here, for the same reason none of
the others are: it would be a worse skill for anyone who isn't us.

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


## License

MIT — see [LICENSE](LICENSE).
