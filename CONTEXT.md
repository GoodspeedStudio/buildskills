# Shared context

Every skill in this library reads from this file. It holds the discipline the
skills have in common: how to decide whether something should be a skill at all,
where the human gate sits, and what a skill owes you when it finishes.

If you are writing a new skill for this repo, this is the contract.

---

## 1. Choose the smallest form

An agent is the most expensive form a solution can take. It needs context, it
needs rules written down, it needs a receipt so its work can be reviewed, and it
needs maintaining as the underlying tools change. Most problems do not need that.

Start at the top and stop at the first yes:

| Question | If yes |
|---|---|
| Would the answer be the same on every project? | **Fix the starter file or component library.** Not a capability. |
| Does it follow fixed rules, or check a known set of conditions? | **Skill.** A hundred lines is often the whole answer. |
| Does it need project context, a choice between alternatives, several sources, or to change several things at once? | **Agent.** The expensive form. |
| Does it chain several capabilities together at a trigger? | **Workflow.** Orchestration, not a new capability. |
| None of the above | **Human decision.** Write it down; do not automate it. |

Each step down costs more to build and more to maintain. A skill that solves the
problem beats an agent that solves it better. A starter file that removes the
problem beats both.

Everything in this repo sits at the second row on purpose. These are all
fixed-rule checks — which is exactly why they are safe to share. The capabilities
that need your client context, your component library and your project history
are the ones you should be keeping.

## 2. The three columns

Every behaviour in every skill belongs to exactly one column. State which.

| AUTOMATE | SUGGEST | HUMAN |
|---|---|---|
| Objective checks | Ambiguous mappings | Brand judgement |
| Repetitive transformations | Component selection | Subjective design |
| Inventory and classification | Responsive recommendations | Final approval |
| Known launch checks | Potential issues | Client interpretation |

A skill that puts everything in the first column is either trivial or lying.

The columns are also how trust gets built. A skill that starts in **suggest** and
earns its way into **automate** over a few projects is one people keep using. One
that starts in **automate** and gets something wrong on a client site gets
switched off and never switched back on.

## 3. Report, never rewrite

Unless a skill's own documentation explicitly says it edits, it reports.

The failure mode this prevents is a skill that silently makes a subjective
change, and the change is only noticed three weeks later by the client. Finding
the problem and fixing the problem are different jobs with different risk
profiles. Most of the value is in the first one.

## 4. Severity, and where the line sits

Findings are graded by **what happens next if you ignore them**, not by how
annoying they are.

- **BLOCK** — the next step cannot proceed correctly. It will guess, fail, or
  produce something that has to be redone.
- **WARN** — the next step will succeed but produce a worse result.
- **NOTE** — hygiene. No downstream consequence.

Drawing that line correctly *is* the skill. A checker that grades everything
BLOCK gets ignored, and a checker that grades everything WARN gets overridden at
six o'clock on a Friday. Never downgrade a BLOCK because the deadline is close —
say it is a BLOCK and let a person choose to ship anyway, on the record.

## 5. Every skill owes you a receipt

When a skill finishes, it states:

- **What it checked** — and what it could not reach
- **What it found** — graded
- **What it changed**, if anything, and under which rule
- **What it deferred** — every unresolved judgement call, named

An unresolved call that is silently resolved is the single most expensive thing
one of these can do. Hand it off by name.

The other half of the receipt is coverage. "No issues found" and "could not read
the file" must never look the same in the output.

## 6. Benchmark before you build

Before adding a skill, finish this sentence: *"We know this works when
____________."*

If you cannot describe the expected change, the problem is not defined well
enough yet. Each skill in this repo states its own success test at the bottom.
A missed benchmark changes the rules, not the skill.

---

## Writing a new skill for this repo

Keep the shape consistent:

```
skills/<name>/SKILL.md
```

With frontmatter:

```yaml
---
name: kebab-case-name
description: What it does, plus the phrases that should trigger it.
---
```

Then, in order: what it is for, the checks or behaviour, the core rule, the three
columns, the output format, and the success test. Reference this file rather than
restating it.
