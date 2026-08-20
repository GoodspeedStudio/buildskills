---
name: framer-seo-fixer
description: Apply on-page SEO fixes directly to any Framer project — titles, meta descriptions, alt text, redirect-link cleanups, anchor text, schema markup, content freshness, canonicals, OpenGraph, RedirectNode hygiene, and internal linking (orphans + hub-and-spoke + anchor distribution). Auto-detects connected data sources and runs in three tiers — Framer-only (free default), Framer + Google Search Console (free, adds CTR-driven rewrites + decay detection + traffic-weighted prioritization), Framer + GSC + Ahrefs (paid, adds backlink-aware suggestions + AI citation tracking + competitor analysis). Use whenever the user says "fix SEO on my Framer site", "tighten my titles", "find orphans", "add FAQ schema to my blog", "bump year markers", "improve internal links", or any Framer + on-page SEO request. Self-contained for all 11 fix patterns.
category: Grow
tags: [framer, seo, on-page]
tools: framer
tools_optional: search-console, ahrefs
---

# Framer SEO Fixer

The fix-layer for on-page SEO on any Framer project. Reads the canvas directly to detect issues, batches CMS edits via `@framer/agent`, applies safe fixes automatically, surfaces risky ones for approval. Works for free with just Framer connected; adds higher-quality detection when GSC or Ahrefs are available.

**This skill edits and publishes.** Everything else in this library reports.
It writes to staging first and surfaces risky fixes for approval — the tier
policy below is the whole safety argument, so read it before pointing this at a
client site.

## Three-tier architecture

| Tier | Requires | Adds |
|---|---|---|
| **Tier 1 — Framer only** | `@framer/agent` connection to your project | All structural detection (title/meta length, missing alt, broken patterns, schema gaps, year tokens, redirects, orphans by sitemap diff). Roughly 80% of typical fixes. |
| **Tier 2 — + Google Search Console** | GSC MCP server connected and authenticated to a verified domain | CTR-driven title/meta rewrites (the high-value rewrites), long-tail term gaps, traffic-weighted prioritization on every fix, decay detection, orphan triage by impression volume |
| **Tier 3 — + Ahrefs** | Ahrefs MCP server with API access | Backlink-aware internal linking, AI search citation tracking (Brand Radar), competitor + keyword volume validation, pre-crawled site audit (faster on large sites) |

The skill **auto-detects** at session start and unlocks features per tier. If only Framer is connected, you get Tier 1. If GSC is added, Tier 2. Etc. YELLOW proposals that need higher-tier data are labelled `"upgrade to Tier N to unlock"`.

## Setup

### Mandatory (every invocation)

1. Run setup (idempotent):
   ```bash
   npx @framer/agent@latest setup
   ```
2. Load the `framer` skill via the Skill tool.
3. Create a session against the user's project. **First run**: ask the user for their Framer project URL. **Subsequent runs**: read it from the cached state file (see Project state cache below).
   ```bash
   npx @framer/agent@latest session new "<framer-project-url>"
   ```
   Capture the session ID (`<sid>` from here on).
4. After session creation, load the auto-generated project-scoped skill `framer-project-<projectId>` via the Skill tool — auto-loads the project's site-map, available components, design tokens.

### Tier detection (every invocation)

After Framer is connected, probe for higher tiers:

```js
// Tier 2: check GSC MCP availability
const gscAvailable = /* check if `gsc-pages` or equivalent MCP tool is callable */;

// Tier 3: check Ahrefs MCP availability
const ahrefsAvailable = /* check if `site-audit-projects` or equivalent is callable */;

state.tier = ahrefsAvailable ? 3 : (gscAvailable ? 2 : 1);
```

Surface the resolved tier to the user at the top of the run:
> **Running in Tier 2 mode** (Framer + GSC). Ahrefs not connected — CTR-driven rewrites available, backlink-aware internal linking not.

### Project state cache

On first run, after the user provides their Framer URL, auto-discover and cache:

```js
// 1. Read all CMS collections and their fields (no hardcoding)
const collections = await framer.agent.getNodesOfTypes({ types: ["CollectionNode"] });
state.cmsCollections = collections.map(c => ({
  id: c.id,
  name: c.name,
  itemCount: c.$itemCount,
  fields: (c.variables || []).map(v => ({ id: v.id, name: v.name, type: v.type, key: v.key })),
}));

// 2. Identify common field semantics by name pattern
//    title fields: /^title$/i, /^seo[\s_]?title$/i, /^meta[\s_]?title$/i
//    meta description: /^meta[\s_]?description$/i, /^seo[\s_]?description$/i
//    slug: /^slug$/i
//    rich text body: type === "richtext"
//    image: type === "image"
//    date: type === "date"
//    FAQ Q/A pairs: /^q\d+$/i and /^(a|answer)\d+$/i
state.fieldRoles = inferFieldRoles(state.cmsCollections);

// 3. Read site-map
state.siteMap = /* from framer.agent.getContext() */;

// 4. Identify hub-detail patterns (for fix #11 — internal linking)
//    Hubs: pages whose path is `/x` where many other pages exist at `/x/<slug>`
state.hubs = deriveHubsFromSiteMap(state.siteMap);

// 5. Resolve title-suffix pattern (some sites append " | Brand")
//    Sample 3 high-impression page titles, compare CMS title vs rendered title
state.titleSuffix = await detectTitleSuffix(state);
```

Save to `~/.claude/projects/<session>/memory/framer-seo-fixer/project-cache.json` so subsequent runs reuse it. Refresh weekly or on user request (`"refresh my project cache"`).

## Three-tier fix policy (GREEN / YELLOW / RED)

| Tier | Action |
|---|---|
| GREEN | Apply directly via `framer.agent.applyChanges` → publish to staging → log as "auto-applied" |
| YELLOW | Draft proposed fix → ask the user → wait for `y`/`n` reply per item |
| RED | Add to "needs your call" log, do not auto-act |

**Hard guardrails:**
- Never auto-edit the home page (`/`) — always YELLOW even for trivial changes
- Never auto-edit any node that's part of an applied layout template — that propagates site-wide
- Cap auto-fixes at 5 simultaneous SET commands per item (more = likely a refactor → escalate to YELLOW)
- Exception: template-image bulk alt fixes are explicitly user-approved and can exceed the cap when the user requests them
- Never auto-deploy to production. Staging only.

## Publish-preflight

Before applying any GREEN fix, call `framer.agent.publish({action: "preview"})` once. If `errors_count > 0`, the project has pre-existing publish blockers (broken code modules, missing components, etc.). Surface to the user:

```
⚠️ Publish blocked — your project has N pre-existing errors. Top causes:
  - <moduleIdentifier>: <count> nodes affected
  - <moduleIdentifier>: <count> nodes affected

Canvas changes will apply but won't publish until you fix these in Framer UI.
Continue applying fixes to canvas anyway? (y/n)
```

If user says yes, continue but skip the publish step. Save fixes-pending state to `seo-audit-pending/<audit-id>-publish-blocked.json`.

---

## Fix patterns

Each fix has: **detect (per tier) → tier policy → implement → verify → output**.

### 1. Titles — length + CTR

**Detect (Tier 1):**
Walk every CMS item's title field + every WebPageNode's `metadata.title`. Count chars. Flag where length + `state.titleSuffix` length > 60.

**Detect (Tier 2 — adds CTR):**
Cross-reference with `gsc-pages` (country = user's primary market, last 30 days, position ≤ 10). For each page with impressions > 200 AND CTR < half the position-expected curve, flag as CTR-priority. These rewrites are higher-leverage than pure length trims.

**Detect (Tier 3):**
Skip canvas walk — use Ahrefs `site-audit-issues` "Title too long" issue + `gsc-pages` for CTR. Same outcome, faster on large sites.

**Tier policy:**
- GREEN: pure length trims that preserve meaning (drop filler words: "How to Determine Your X" → "How to X")
- YELLOW: substantive rewrites of high-impression underperformers — surface as proposal, wait for approval before shipping

**Implement (CMS-backed):**
```js
const dsl = updates.map(([id, newTitle]) =>
  `SET ${id} ${state.fieldRoles[collectionId].titleKey}="${newTitle.replace(/"/g, '\\"')}";`
).join(" ");
await framer.agent.applyChanges(dsl);
```

**Implement (WebPageNode metadata):**
```bash
npx @framer/agent@latest apply-changes -s <sid> -p "/path" -e 'SET <nodeId> metadata.title="..."'
```

**Verify:** re-read item, count chars, confirm new value present.

**Output:** per-item `slug → old (chars) → new (chars)` + a Tier-2 tag on CTR-driven rewrites.

### 2. Meta descriptions — length + CTR

Same detection + tier policy as titles. Length target ≤ 155 chars. CTR-driven applies the same way at Tier 2+.

**Implement:**
```js
SET ${itemId} ${state.fieldRoles[collectionId].metaDescKey}="..."
```

Skip when current value is already under threshold (canvas walks can be stale if recently edited).

**Output:** per-item `slug → old chars → new chars` + Tier-2 tag where relevant.

### 3. Alt text — three modes

**Detect (Tier 1):**
Walk every node with image `fill` (i.e., `fill` starts with `http(s)://` and ends with image extension). Group by:
- Asset URL repetition (same URL across many nodes = template asset, often decorative)
- Ancestor section name (Hero, Services, Features, Footer)
- Existing alt vs missing

**Detect (Tier 2 — adds traffic):**
Cross-reference owning page with GSC top-pages. Prioritize alt fixes on pages with > 100 monthly impressions.

**Detect (Tier 3):**
Use Ahrefs `site-audit-page-explorer` filtered by `links_count_images_without_alt` desc — gives per-page missing counts without walking the canvas.

**Tier policy (mode determines tier):**

**Mode A — Decorative auto-fix (GREEN)**
Asset URLs that repeat > 5× site-wide AND nodes named "Dots", "Pattern", "BG", "Divider", "Wave" etc. Set `altText=""` (empty — screen readers correctly skip).

**Mode B — Section-based template alt (YELLOW for first run, then auto)**
Bulk template images where vision per-image isn't practical. Categorize by ancestor section name → assign one alt pattern per section. Get user approval ONCE for the pattern, then apply.

**Mode C — Per-image vision (YELLOW)**
For high-traffic standalone pages (Tier 2 identifies these), surface as YELLOW with image-URL list; deferred to a dedicated session with vision.

**Implement (Mode A + B share pattern):**
```js
const dsl = imageNodes.map(n =>
  `SET ${n.id} altText="${categorize(n).alt.replace(/"/g, '\\"')}";`
).join(" ");
await framer.agent.applyChanges(dsl);
```

**Verify:** re-read sample nodes; confirm `altText` is set.

**Output:** total nodes touched, breakdown by section/mode.

### 4. Redirect-link cleanup

**Detect (Tier 1):**
Read the project's own `RedirectNode` collection — these are the canonical "X → Y" pairs the user has declared. Walk all CMS rich text + WebPageNode descendants for `link.href` values matching any redirect's `from`. Auto-rewrite the anchor's `href` to the redirect's `to`.

Also flag built-in patterns regardless of RedirectNode declarations:
- `https://www.<domain>/...` → strip `www.` (if domain is the user's own and root is non-www)
- `http://<domain>/...` → upgrade to `https://`
- Trailing slash variants where canonical is slashless (auto-detect by resolving live URL with one curl per pattern)

**Detect (Tier 3):**
Ahrefs `site-audit-issues` "Links to redirects" gives precise source-target pairs without canvas walking.

**Tier policy:**
- GREEN: rewrites matching declared RedirectNodes + built-in safe patterns (www/http/trailing)
- YELLOW: intent-change redirects (target is semantically different from source — e.g., glossary → service page)
- YELLOW: killed-page redirects (target is the homepage — content was likely deleted; ask whether to repoint or remove link)

**Implement:** use the rich-text walker (Reusable patterns) to find and SET virtual TextRun `link.href` values in bulk.

### 5. Anchor text quality

**Detect (Tier 1):**
Walk all internal `link.href` in CMS rich text. Flag:
- Generic anchors: `click here`, `read more`, `learn more`, `here`, `this`, `link`, or the bare URL itself
- Exact-match anchor stuffing (same anchor used > 3× site-wide for the same URL)
- Anchors pointing at known-redirect URLs (cross-references fix #4 — handle there to avoid double-fixing)

**Detect (Tier 3):**
Ahrefs anchor-distribution data — faster than walking.

**Tier policy:**
- GREEN: generic anchor replacement (existing link stays, anchor becomes destination page's title truncated to first clause if > 60 chars)
- YELLOW: keyword-stuffed anchors needing strategic rewrite

**Implement:**
```js
// For each generic-anchor TextRun, SET its text to the resolved destination title
SET v:itemId/fieldId:block:run text="<new anchor>";
```

### 6. Schema markup (JSON-LD)

**Detect (Tier 1):**
- Article schema on blog-like CMS collections (heuristic: has title, slug, date, body fields, image). Walk each item's owning WebPageNode for `<script type="application/ld+json">` presence in custom code.
- FAQ schema: any collection with Q/A field pairs (`Q1`/`A1`, `Q2`/`A2`, ...) — these can output FAQ schema with CMS variable bindings.
- Organization schema on home + about.

**Detect (Tier 2 — adds traffic):**
Prioritize pages with > 500 monthly impressions for rich-result eligibility (rich results matter most where there's already SERP visibility).

**Tier policy:**
- YELLOW always (template-level structural work; affects layout + rich-result eligibility)
- Implementation = `<script type="application/ld+json">` in Page Settings → Custom Code → End of `<head>`
- For CMS detail templates, JSON-LD references CMS variables: `{{Title}}`, `{{Q1}}`, `{{A1}}`, etc.

**Output (proposal):** per-template, draft the JSON-LD snippet with CMS variable bindings; user pastes into Framer UI. This skill can't apply custom code via the agent CLI.

### 7. Content freshness markers

**Detect (Tier 1):**
Scan all CMS title + meta + body fields for year tokens (`2020` through current year - 1). Filter to those used as freshness markers (`"in 2024"`, `"2024 guide"`, `"updated 2024"`, etc.).

**Detect (Tier 2):**
Cross-reference with GSC: pages with stale year tokens AND > 100 monthly impressions get priority — bumping year on a high-traffic page that's already ranking is a quick CTR win.

**Tier policy:**
- GREEN: bulk-bump to current year IF the item's `date` field (auto-detected via fieldRoles) is within last 12 months — proves the content was recently updated, the year text is just stale
- YELLOW: items where the date is > 12 months old — bumping year on a year-old article without re-validating content is misleading

**Implement:**
```js
const TARGET_YEAR = new Date().getFullYear();
// For each matched field: replace stale years with TARGET_YEAR, build SET batch
```

**Verify:** re-read field, confirm year updated, confirm `date` field unchanged.

### 8. Canonical tags

**Detect (Tier 1):**
For each WebPageNode, check `metadata.canonical`. Flag where:
- Missing on a CMS detail page that's been renamed (slug history mismatch)
- Pointing at a URL with a different domain or protocol than the live site

**Tier policy:** GREEN — auto-fix to match the resolved live URL.

**Implement:**
```bash
npx @framer/agent@latest apply-changes -s <sid> -p "/path" -e 'SET <pageId> metadata.canonical="https://<domain>/<correct-path>"'
```

### 9. OpenGraph / social image

**Detect (Tier 1):**
Walk WebPageNodes for `metadata.socialImage`. Flag missing.

**Detect (Tier 2):**
Prioritize pages with > 100 monthly impressions — bad social previews hurt sharing-driven traffic.

**Tier policy:**
- GREEN for CMS items with a populated `image` field (bind it to `metadata.socialImage` via CMS variable reference)
- YELLOW for pages with no existing image — needs user input

**Implement:**
```js
SET ${webPageId} metadata.socialImage="var(--variable-<image-field-id>)"
```

### 10. RedirectNode hygiene

**Detect (Tier 1):**
Read all `RedirectNode` instances. Look for:
- Chains: A → B → C
- Stale: source path is now a live page in the sitemap
- Broken targets: target path is a 4xx (resolve with one curl per redirect — bounded)
- Wildcard redirects with malformed templates

**Detect (Tier 2):**
GSC impressions on redirect source URLs over 90 days — redirects with zero impressions are deletion candidates.

**Tier policy:**
- GREEN: collapse chains (A → C directly), delete redirects with zero impressions in last 90 days (Tier 2 only)
- YELLOW: redirects pointing at 4xx — deletion vs repoint is a content decision

**Implement:**
```
DEL <redirect-id>;
SET <redirect-id> to="<final-url>";
```

### 11. Internal linking — orphans, single-dofollow, hub-and-spoke, anchor distribution

**Detect (Tier 1 — sitemap diff):**
Build the universe = all WebPageNodes + all CMS items. Walk every internal `link.href` across the site (CMS rich text + WebPageNode descendants) to build a graph. Orphans = pages in the universe with zero incoming edges. Single-dofollow = pages with exactly one incoming edge.

**Detect (Tier 2 — traffic-weighted):**
Cross-reference orphans with `gsc-pages`. Orphans with > 50 monthly impressions are high-leverage — they're already getting discovered in search but have no internal pathway. Surface those first.

**Detect (Tier 3):**
Ahrefs site-audit "Orphan page" issue + backlink-aware suggestions (pages with strong external backlinks should pass authority to more internal targets).

**Group orphans by URL prefix** to identify the hub responsible. Pattern: `/<prefix>/<slug>` → hub is `/<prefix>` (or its plural). Use `state.hubs` cache.

**Tier policy:**

| Finding | Tier | Why |
|---|---|---|
| Generic anchor replacement | GREEN | Low risk — destination unchanged, just better signal |
| Anchors at known redirects | (handled by fix #4) | Avoid double-fixing |
| Adding a CMS Collection List to a hub page | YELLOW | Structural addition — needs visual design approval |
| New contextual blog-to-vertical links | YELLOW | Auto-insertion into rich text bodies is risky |
| Anchor strategy reorganization across a cluster | YELLOW | Affects link equity flow |
| Net-new hub page | RED | Content + design strategy decision |
| Topic-cluster restructuring | RED | Content strategy decision |

**Implement — GREEN (generic anchor replacement):**
Walk CMS rich text for `TextRun` with `link.href` set AND text matching the generic list. Resolve destination's title via slug → CMS lookup. Replace the run's text. See Reusable patterns.

**Implement — YELLOW (hub CMS Collection List proposal):**
For each hub, READ the hub page and check whether it already has a `collectionList.collection` binding to the children collection. If not, draft a YELLOW proposal:
- Hub page: `/<hub>`
- Collection to bind: `<id>` (`<name>`)
- Proposed layout: card grid (3 cols desktop / 2 tablet / 1 mobile) — adjust based on the site's existing grid patterns
- Anchor text per card: child page title
- Snippet per card: first 100 chars of meta description

Surface as YELLOW; never auto-build (visual design needs approval).

**Implement — YELLOW (contextual blog-to-vertical links):**
1. Build a topic-keyword map from vertical landing page slugs + their titles
2. Scan blog-like CMS items for trigger-keyword matches in title + body
3. For each match where the post doesn't already link to the vertical page, draft a proposal: source post → target URL → suggested anchor + paragraph placement
4. Surface as YELLOW with concrete `SET v:itemId/fieldId:block:run` recommendations

**Verify:**
- After publish, re-run the orphan walker to confirm reduction
- For anchor replacements, sample 5 affected pages and confirm new anchor text rendered

**Output:**
- Orphan count by hub before/after
- Generic anchor replacements applied (per cluster)
- YELLOW proposals: hub CMS lists, contextual link additions
- RED: structural recommendations

---

## Sub-skill delegation (all optional)

This skill is self-contained for all 11 fix patterns. Sub-skills below add deeper strategic analysis on adjacent SEO surfaces — invoke only when the user asks or when the finding is genuinely outside this skill's fix layer.

Invoke via the Skill tool — **don't expect the matcher to auto-load from prose mentions**.

| When to invoke | Sub-skill | Why optional |
|---|---|---|
| Pages with GSC anonymous queries showing long-tail terms not present in page content | `seo-content-refresh` (if installed) | Inline detection identifies gaps; the sub-skill drafts the section additions in your voice. |
| Pages losing organic traffic vs previous 30d → diagnose cause before deciding fix tier | `seo-decay-monitor` (if installed) | Tactical title/meta fixes don't need decay diagnosis; only invoke when traffic loss is the trigger. |
| Baseline + measurement before applying fixes (so you can prove the fix moved the needle) | `seo-eval-ledger` (if installed) | Only worth invoking when measuring fix impact matters. |

**Default mode: don't invoke sub-skills.** Add them when the scope of the request warrants strategic depth.

Internal linking work is **handled inline by fix pattern #11** — no external sub-skill required.

---

## Workflow

1. **Setup** (mandatory section above) — connect Framer, detect tier, load/refresh project cache.
2. **Publish-preflight**: call `framer.agent.publish({action: "preview"})`. If `errors_count > 0`, warn the user and decide whether to proceed (canvas-only mode).
3. **Detect**: run all 11 fix patterns' detectors at the resolved tier. Cache results in `state.*` for reuse.
4. **Triage**: categorize each finding into GREEN / YELLOW / RED per the tier policy.
5. **Baseline (optional)**: if `seo-eval-ledger` is installed AND user wants impact measurement, snapshot metrics for every page about to change.
6. **Apply greens**: build single batched `applyChanges` DSL where possible. One call per fix type. Re-read post-apply to verify.
7. **Draft yellows**: present to user as numbered list with `y`/`n` per item. Save audit-pending JSON.
8. **Log reds**: surface separately, aggregated for the user's monthly review.
9. **Publish**: if publish-preflight was clean, run `confirm_publish` with the hash. If blocked, save `seo-audit-pending/<audit-id>-publish-blocked.json`.
10. **Report**: summary of GREENs applied, YELLOWs awaiting decision, REDs logged. Tag every Tier-2 / Tier-3 enhancement so the user can see what their connected data unlocks.

---

## Reusable patterns

### Walking CMS rich text for href patterns

CMS rich-text fields are JSON trees with virtual IDs like `v:<itemId>/<fieldId>:block:run`. Walk recursively:

```js
function walkRichText(itemAttrs, fieldKeys, onLinkNode) {
  for (const key of fieldKeys) {
    const tree = itemAttrs[key];
    if (!Array.isArray(tree)) continue;
    const stack = [...tree];
    while (stack.length) {
      const node = stack.pop();
      if (!node || typeof node !== "object") continue;
      const href = node.attributes?.link?.href;
      if (href) onLinkNode(node, href, key);
      if (Array.isArray(node.children)) stack.push(...node.children);
    }
  }
}
```

Then build SET batch: `SET <virtualId> link.href="<new>"` per match.

### Mapping URL paths → CMS item IDs

Read the collection at depth 1, find item by `$control__slug`:

```js
const col = await framer.agent.serialize({ id: COLLECTION_ID, depth: 1 });
const item = (col.children || []).find(i => i.attributes?.$control__slug === targetSlug);
```

### Inferring CMS field roles by name pattern

```js
function inferFieldRoles(collections) {
  const roles = {};
  for (const c of collections) {
    const role = { titleKey: null, metaDescKey: null, slugKey: null, dateKey: null, imageKey: null, faqPairs: [] };
    const qPairs = {}, aPairs = {};
    for (const v of c.fields) {
      const name = v.name.toLowerCase();
      if (/^title$/.test(name) || /seo[\s_]?title/.test(name)) role.titleKey = v.key;
      else if (/meta[\s_]?description/.test(name) || /seo[\s_]?description/.test(name)) role.metaDescKey = v.key;
      else if (/^slug$/.test(name)) role.slugKey = v.key;
      else if (v.type === "date") role.dateKey = v.key;
      else if (v.type === "image" && !role.imageKey) role.imageKey = v.key;
      const qMatch = name.match(/^q(?:uestion)?[\s_]?(\d+)$/);
      const aMatch = name.match(/^a(?:nswer)?[\s_]?(\d+)$/);
      if (qMatch) qPairs[qMatch[1]] = v.key;
      if (aMatch) aPairs[aMatch[1]] = v.key;
    }
    for (const n of Object.keys(qPairs)) {
      if (aPairs[n]) role.faqPairs.push({ q: qPairs[n], a: aPairs[n] });
    }
    roles[c.id] = role;
  }
  return roles;
}
```

### Deriving hubs from sitemap

```js
function deriveHubsFromSiteMap(siteMap) {
  // siteMap is { nodeId: path }
  const paths = Object.values(siteMap);
  const prefixCounts = {};
  for (const p of paths) {
    const parts = p.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const prefix = "/" + parts[0];
      prefixCounts[prefix] = (prefixCounts[prefix] || 0) + 1;
    }
  }
  // Prefixes with > 5 children paths AND that prefix itself exists as a page = hub
  return Object.entries(prefixCounts)
    .filter(([prefix, count]) => count >= 5 && paths.includes(prefix))
    .map(([prefix]) => prefix);
}
```

### Categorizing publish-blocked errors

```js
const byModule = {};
for (const e of preview.errors || []) {
  const mod = e.error?.moduleIdentifier || "unknown";
  const pattern = mod.replace(/screen\/[a-zA-Z0-9_]+/, "screen/<id>");
  byModule[pattern] = (byModule[pattern] || 0) + 1;
}
```

Surface top-3 patterns as a single RED item with affected counts so the user knows where to look in Framer UI.

### Bulk template alt fix with section categorization

```js
function classify(img) {
  const ancestorStr = (img.ancestorNames || []).join(" | ").toLowerCase();
  const name = (img.name || "").toLowerCase();
  const urlBase = (img.fill || "").split("/").pop();
  // Decorative: high URL repetition + decorative naming
  if (state.decorativeUrls.has(urlBase) || /\b(dots|pattern|bg|background|divider|wave|grid)\b/.test(name)) {
    return { alt: "", section: "decorative" };
  }
  // Section-based fallback — use ancestor names
  for (const sectionPattern of ["hero", "service", "feature", "testimonial", "footer", "team", "logo"]) {
    if (ancestorStr.includes(sectionPattern)) {
      return { alt: `${state.projectName} ${sectionPattern} illustration`, section: sectionPattern };
    }
  }
  return { alt: `${state.projectName} page illustration`, section: "other" };
}
```

Confirm the categorization patterns + alt strings with the user ONCE before the auto-fix run.

---

## Output discipline

- One report per fix-type batch (don't spam — combine related fixes)
- Greens applied silently; only totals listed in summary
- Yellows: max 10 per turn, capped per fix type
- Reds: aggregated separately for the user's monthly review
- After publish-success: include staging URL in the digest
- After publish-blocked: include moduleIdentifier breakdown
- Every line tagged with its tier — so the user can see what GSC/Ahrefs unlocks

## When NOT to use this skill

- Strategic / structural decisions (hub-list builds, content rewrites, page deletions) — those are RED-tier surfaces, not fix-layer work
- Code component edits — use the `framer` skill directly
- Production deploys — manual only, never automatic

## Audit ID + state files

Format: `framer-seo-fix-YYYY-MM-DD-<project-slug>`

State paths (per Framer project):
- Project cache: `~/.claude/projects/<session>/memory/framer-seo-fixer/<project-id>/project-cache.json`
- Pending approvals: `~/.claude/projects/<session>/memory/framer-seo-fixer/<project-id>/audit-pending/`
- Applied + staged: `~/.claude/projects/<session>/memory/framer-seo-fixer/<project-id>/audit-applied/`
- Publish-blocked: `<pending>/<audit-id>-publish-blocked.json`

## License

MIT. See LICENSE.
