---
name: arrow-sandbox
description: Use when building, reviewing or porting UI through the sandbox workflow - the build/discover/prove/preview/gate/package/verify/port chain with the package that owns each step, story discovery and lab routes, shell and canvas lifecycle, confined preview rules, exact import spellings, and what the consumer owns instead of the family.
---

# The sandbox

The sandbox is the generic UI build, story verification, preview, and
port-to-final-code workflow. The story shape comes from the components
package, navigation comes from the router package, and this package owns
story discovery, lab routes, shell/canvas/viewer lifecycle, and confined
preview.

## The workflow chain

Each step has one owner. A step that needs a different package calls it;
it does not reimplement it.

| Step | What happens | Owner |
|---|---|---|
| `build` | The lab shell and the consumer's stories compile into one app. | the consumer's build, mounting `startLab` from this package |
| `discover` | Story files are found, invalid modules isolated, order made deterministic, duplicate ids refused. | `arrow-sandbox` (`discoverStories`) |
| `prove` | Each variant renders as a named reachable state against a fixture. | the story contract in `arrow-components/stories`, written by the consumer |
| `preview` | The selected app is served, confined, for a look in a real browser. | `arrow-sandbox` `./preview` |
| `gate` | Scans and neutral validators refuse what must not ship. | `arrow-guard` (scan), `arrow-tooling` (validators), `arrow-toolkit` (`arrow vendor check`) |
| `package` | The verified workspace becomes a portable artifact with canonical bytes, sha256 provenance and receipts. | `arrow-tooling` (artifacts) |
| `verify` | Every file's integrity and the revision chain are checked before anything is written. | `arrow-tooling` (provenance and receipts) |
| `port` | The verified artifact is materialized into the consumer's final code. | `arrow-tooling` (materialization) into consumer-owned code |

The chain is the flow a UI change follows from source to final code. A
story proves a component before it is ported; nothing is ported that has
not passed the gate and the verify step.

## Import spellings

**The story shape is imported from `arrow-components/stories`, never
re-declared.** This package re-exports it for convenience, but one
package owns the shape and a second declaration is a second contract.

```ts
import { defineStories, type StoryDefinition } from "arrow-components/stories";
import {
  storyModuleOf,
  defineStoryModule,
  discoverStories,
  ownStoryHandle,
  mountArrowStory,
  resolveStoryRoute,
  hrefForStory,
  storyForId,
  presentationFor,
  mountStoryCanvas,
  routeHasDetails,
  createChromeLifecycle,
  bindHorizontalResize,
  createLayoutController,
  WIDTH_PRESETS,
  fallbackStorage,
  startLab,
  type StoryModule,
  type StoryContext,
  type StoryHandle,
  type LabRoute,
} from "arrow-sandbox";
import { startPreview } from "arrow-sandbox/preview";
```

The subpath entries are `arrow-sandbox/viewer` (routes and canvas),
`arrow-sandbox/shell` (lifecycle, chrome, layout, lab), and
`arrow-sandbox/preview` (confined preview). The router entry is separate:

```ts
import { createRouter, type RouteResolution, type TransitionContext } from "arrow-router";
```

## Discovery and lab routes

`discoverStories` isolates an invalid module (it is reported and never
rendered), orders stories deterministically, and refuses duplicate ids
across a story and its child slugs. Discovery I/O types live here, not in
the components package.

The route layer owns canonical encoded destinations and explicit
not-found results: `resolveStoryRoute(pathname, search, index)` answers
a `LabRoute`, `hrefForStory` builds the canonical href, `storyForId`
looks a story up, and `routeHasDetails` says whether the route carries
the details pane. An invalid `?variant` or `?fixture` selection is
dropped, not a 404. Presentation is decided by `presentationFor` and
drawn by `mountStoryCanvas`, separately from routing.

## Lifecycle

The component handle rules (mount/update/dispose) apply to every story
the lab mounts, and the shell makes them observable:

- `ownStoryHandle` wraps a render disposer into a handle whose `dispose`
  is idempotent and whose `update` after `dispose` is a no-op.
- `createChromeLifecycle()` returns `{ signal, own, dispose }`: chrome
  listeners are owned in one place and released in reverse ownership
  order when the chrome is disposed.
- A story replacement disposes the previous render exactly once. The
  stage carries `data-dispose-count` so a test can prove it.
- A render that lands after its story was replaced is dropped by the
  stale `renderSequence` check, never painted into the new story.
- `own()` called after dispose runs immediately: nothing registers into
  a dead lifecycle.
- An active horizontal resize is torn down with the chrome
  (`bindHorizontalResize`); `createLayoutController` persists the layout
  through `fallbackStorage()` when there is no storage.

## Diagnostic isolation

The shell isolates a render error and draws an inline diagnostic in the
canvas (`data-lab-canvas-diagnostic`): one broken story does not take the
lab down. Per-variant checks fail HARD at load: a module that does not
validate is isolated, reported, and never rendered. The two halves are
deliberate: looking at one broken story must not hide every other story,
and a broken story shape is a bug the load reports.

## Confined preview

`startPreview` (from `arrow-sandbox/preview`) serves ONLY the selected
app, on an ephemeral loopback port. Confinement is the rule, not a
preference:

- A requested path must be portable and resolve inside the app root.
  Absolute paths, win32 drive or UNC forms, backslashes, empty and dot
  segments are refused, and the resolved real path is checked again
  after symlink resolution, so a symlink cannot escape the root.
- A root without an `index.html` is refused.
- A start that receives an already-aborted signal refuses to start.
- `close()` is idempotent, and an abort after start closes the server.

The preview is never a public server. It exists to look at one app while
building it.

## Consumer ownership

The family ships the machinery; the consumer owns the content. A
consumer's story files, fixtures, and reference content stay
consumer-owned and are never absorbed into the family by renaming. The
port step materializes verified artifacts into the consumer's tree, and
what lands there belongs to the consumer to edit from then on. A
vendored copy is never edited: customisation goes in the consumer's own
overlay.

## The checklist

- [ ] The story shape is imported, never re-declared.
- [ ] Every UI change follows the chain: nothing skips gate or verify on
      its way to port.
- [ ] Discovery reports invalid modules; the lab never renders one.
- [ ] Preview serves one app on loopback and refuses every escape.
- [ ] Dispose is idempotent everywhere a story or the chrome is torn down.
- [ ] The ported code and its stories are treated as consumer-owned.
