# arrow-skills

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

The Arrow.js (`@arrow-js/core` 1.0.6) conventions: the rulebook, the API
reference, the runtime field notes, and the skills that teach them.

Arrow's footguns are hard runtime errors that pass `tsc` and fail only
when the component renders. The skills are what a guard cannot see: the
decisions, the contracts, and the patterns that only show up in a browser.

## What is in it

| Skill | What it teaches |
|---|---|
| `arrow-js` | The rulebook: templates, reactivity, keyed lists, lifecycle, and the footguns. |
| `arrow-js-runtime` | The runtime half: floating UI, positioning, focus, measuring, and the traps that only show up in a browser. |
| `arrow-js-api` | The 1.0.6 API reference, with the source file that proves each behaviour. |
| `arrow-component-contract` | The mount, update and dispose contract, the host slot pattern, and when a component takes reactive state. |
| `arrow-composed-view` | The static shell and host slots, the one-shape-per-slot rule, the disposer collection, and the static-versus-reactive decision. |
| `arrow-css` | Prefix isolation, scoping that beats a host's specificity, the CSS checks, and the class-attribute versus classList conflict. |
| `arrow-stories` | The story definition shape imported from the contract, what a variant means, fixture-backed props, the module form and handle rules, and the viewer contract. |
| `arrow-router` | Route resolution ownership, explicit not-found reasons, stale-transition guards, link interception, and lifecycle semantics. |
| `arrow-storyviewer` | Story discovery, canonical routes, responsive canvas, consumer chrome slots, lifecycle, and the boundary from actual Arrow sandboxing. |

| Path | What it is |
|---|---|
| `docs/rulebook.md` | The full rulebook, with every footgun's wrong and right example. |
| `docs/field-notes.md` | The runtime notes: floating UI, measuring, focus, and the traps. |
| `scripts/check-skills.mjs` | The check. Every skill has valid frontmatter, a name that matches its directory, a description that says WHEN to use it, and no dashes. |

## Installing them into a repo

```sh
node ../arrow-guard/scripts/install.mjs /path/to/repo
```

That copies the guard in, installs every skill in this repo into the
host's `.omp/skills/`, and adds a `check:arrow` script. It does not touch
the host's pipeline.

## Checking them

```sh
pnpm check
```

## The version pin

The skills describe `@arrow-js/core` **1.0.6**. The API reference carries
the source file that proves each behaviour, so a claim can be checked
rather than believed. If the version moves, the reference is re-read from
the installed package and the skills are updated in the same change.

## Licence

MIT.
