---
name: style-tile
description: Turn a client's words and reference sites into a style tile that can be signed off before anyone designs a page. Produces the type ramp, colour roles with contrast already checked at the sizes they will be used, buttons and their states, card and surface treatment, imagery direction and motion character. Decodes what a client actually liked about a reference rather than copying it. Use when the user says "style tile", "art direction", "visual direction", "moodboard", "what should this look like", or before designing the first page of a B2B SaaS site.
category: Design
tags: [style-tile, art-direction, design-system, b2b-saas]
mode: makes
tools:
works_with: figma, framer, webflow, any design tool
tools_optional: figma
---

# Style Tile

A style tile is the cheapest place to have the argument about what a site looks
like. It is a page of type, colour, buttons and surfaces with no layout, and
that is the point: nobody can approve or reject a hero image when there isn't
one, so the conversation stays on the things that will be reused everywhere.

Skip it and you have the same argument in page comps, where each round costs a
day instead of an hour, and where "I don't like the blue" arrives after forty
screens use the blue.

**This skill makes an artefact.** It does not touch your site.

## Input

From [the questionnaire](../website-plan/questionnaire.md):

- **Q2**, five words for the business
- **Q5**, three words for how customers should feel
- **Q16**, two or three sites they like, and what specifically
- **Q17**, sites or styles they dislike, and why
- **Q18**, existing assets: logo, colours, fonts, guidelines
- **Q19**, whether photography and video exist or need sourcing

Q17 is the most useful of these. What someone rejects is specific and honest.
What they say they want is usually borrowed from a site they admire.

## Decode the references before using them

A client naming three sites is not asking for those three sites. Something
specific caught them, and it is rarely what they say.

For each reference, name the attribute in a form that transfers:

| They said | What to test |
|---|---|
| "Clean, like Linear" | Do they mean the restraint, the type contrast, the density, or the dark ground? |
| "Bold, like Stripe" | The colour, the illustration, or the confidence of the type scale? |
| "Premium" | Space, or materials, or slowness of motion? Usually space. |

Then check the references against each other. Three sites with nothing in common
means the client has not decided, and the style tile is the wrong place to find
that out silently. Say it, and ask which one is closest.

Check the references against Q2 and Q5 too. Five words saying "precise,
technical, no-nonsense" alongside three warm, illustrative reference sites is a
contradiction worth resolving on a call, not in Figma.

## What the tile contains

Everything here is a decision that gets reused. Nothing here is a layout.

### Type

One or two families. Three needs an argument.

A ramp with real values, not t-shirt sizes: display, H1, H2, H3, lead, body,
small, caption. For each, the size, weight, line height and letter spacing.
Include the mobile value, because a display size that works at 1440 and was
never checked at 375 is the most common thing a tile gets wrong.

State the body measure, 65 to 75 characters. B2B SaaS sites are text-heavy and
this is where they most often fail to be readable.

### Colour, as roles

Not a palette of swatches. Roles: page background, elevated surface, primary
text, secondary text, border, accent, and the states — hover, focus, disabled,
error, success.

**Check contrast at the size each pairing is actually used**, and record the
ratio in the tile. A colour is not accessible; a colour at a size is. An accent
that passes on a 16px button label and fails on a 12px badge needs a second
value for badges, decided now, or it becomes forty findings later. Body text
needs 4.5:1, large text 3:1, and interface borders and icons 3:1.

If the site sells to enterprise or public sector, this is not polish. It is the
procurement questionnaire, answered early.

### Buttons and controls

Primary, secondary, tertiary. Every state drawn: default, hover, focus-visible,
active, disabled, loading.

**Focus states are the most common omission,** because designers remove the
browser default and forget to replace it. A style tile without a focus state
ships a site nobody can use with a keyboard.

Also: the border radius, and whether it is consistent across buttons, inputs,
cards and images. Inconsistent radius is the single fastest way a site reads as
unfinished.

### Surfaces

How a card is distinguished from the page: border, fill, shadow, or nothing.
Pick one and hold it. If shadows are used, one or two elevations, tinted toward
the brand hue rather than black, because pure black shadows on a warm ground
read grey and dirty.

### Imagery

What kind, and whether it exists. From Q19.

Name the treatment: photography and its grade, illustration and its weight,
product UI and how it is framed, or none. "None" is a legitimate and often
correct answer for B2B SaaS, and deciding it early stops a project stalling on
stock photography nobody wanted.

If assets need sourcing, say so here with an owner. Unowned image sourcing is
the most reliable cause of a launch date moving.

### Motion

One line of character, then the values: duration, easing, and what moves.

Most B2B SaaS sites need less than they use. Scroll-triggered reveals on every
section make a page feel slow and make it hostile to anyone with a vestibular
disorder. State the `prefers-reduced-motion` behaviour in the tile so it is
built in rather than retrofitted.

## Fitting an existing brand

If Q18 supplies guidelines, the tile is a translation, not an invention. Print
brand colours frequently fail contrast on screen, and brand fonts frequently
lack the weights an interface needs.

Do not silently change brand values. Show the brand value, the problem, and the
smallest adjustment that fixes it, and let the brand owner decide. "Your brand
orange is 2.4:1 on white and fails at every size; this darker orange is 4.8:1
and reads as the same colour" is a conversation. Quietly changing it is how a
design gets rejected for a reason nobody can articulate.

## Sign-off

Present two directions at most, and make them genuinely different. Three
directions produce a committee, and the client picks pieces from each, which is
how a site ends up with no point of view.

Say what each direction commits to and what it gives up. A direction with no
trade-off is a direction nobody has thought about.

Get it signed off before page design starts. That is the entire purpose.

## What this does not do

- It does not design pages. It settles the decisions pages reuse.
- It does not build a component library. `design-system-translator` maps this
  onto tokens once the direction is agreed.
- It does not pick for the client where the inputs conflict. It names the
  conflict and asks.
