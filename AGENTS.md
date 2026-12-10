# AGENTS.md - arrow-skills

This repo is the Arrow.js (`@arrow-js/core` 1.0.6) conventions: the skills
a project reads, and the reference behind them.

## What belongs here

| Path | Rule |
|---|---|
| `skills/` | The conventions. Each skill is a directory with a `SKILL.md` and frontmatter. |
| `docs/` | Reference material that is too long for a skill. |
| `scripts/check-skills.mjs` | The check. |

## What does NOT belong here

- **The scanner.** The guard is a tool, and it lives in its own repo.
- **The copy-ready pieces.** The component contract's code, the runtime
  helpers and the story runtime live in the components repo. This repo
  teaches the contract; it does not ship the code.
- **A project's own Arrow overlay.** A project that needs a rule specific
  to it writes that rule in its own skill directory. This repo carries the
  UNIVERSAL rules.
- **Product behaviour.** No host repo's components, no product's tokens.

## The rules for changing a skill

1. **A rule that is not verified does not go in.** A skill carries the
   label `Verified` or `Hypothesis`. A behaviour that was observed but not
   confirmed against the pinned source is a HYPOTHESIS, and it says so.
2. **No repo names.** The skills ship to repos that have never heard of the
   repos the rules were learned in. A path like `templates/admin/src/views/x.ts`
   is noise in a general toolkit.
3. **Every footgun gets the wrong example AND the right one.** A rule
   without a working example is a rule nobody can apply.
4. **A description says WHEN to use the skill.** Not what it is. The
   description is what a harness matches on, and "this skill explains
   templates" does not tell it when to load the skill. The check enforces
   it.
5. **The name matches the directory.** The check enforces it.

## The checks

```sh
pnpm check
```

## The prose rules

No em dashes and no en dashes. The check enforces it.

No personal identifiers, no product names, no paths from a specific
project.
