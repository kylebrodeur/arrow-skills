---
name: arrow-stories
description: Use when building or reviewing Arrow.js components through stories - the story definition shape imported from the family story contract, what a variant means and does not mean, fixture-backed props, the module form and its handle rules, the viewer contract, and how a story proves a component rather than decorating it.
---

# Stories

A story is a component rendered with chosen props, in a shape a person can
look at. It is a way of seeing a component's states, and it is the place
where the states are named.

## The shape

**The story shape is imported, never re-declared.** One package owns it,
and a story file only fills it in:

```ts
import { defineStories, type StoryDefinition } from "arrow-components/stories";
import { mountStoreCard } from "./components/StoreCard.js";
import { storeFixtures } from "./fixtures/store-fixtures.js";

export default defineStories({
  title: "Components / Store Card",
  description: "A purchasable product: the name, the price, and the buy button.",
  status: "live",
  variants: {
    "Available": {
      notes: "The normal case. The button is enabled.",
      fixture: "available",
      render: (root) => mountStoreCard(root, storeFixtures.available),
    },
    "Sold out": {
      notes: "The product is sold out, so the button is disabled and says so.",
      fixture: "soldOut",
      render: (root) => mountStoreCard(root, storeFixtures.soldOut),
    },
    "Busy": {
      notes: "A checkout is in flight. The button is busy and cannot be pressed again.",
      render: (root, context) => mountStoreCard(root, context.fixture ?? storeFixtures.busy),
    },
  },
  fixtures: [
    { id: "available", label: "Available" },
    { id: "soldOut", label: "Sold out" },
    { id: "busy", label: "Busy" },
  ],
});
```

| Key | What it is |
|---|---|
| `title` | Where the story sits in the viewer, as a path. |
| `description` | One line saying what the component is. |
| `status` | `live`, `draft` or `deprecated`. Omitted means `draft`. |
| `presentation` | `component`, `fixed-pane` or `fill`. The only canvas mode field. |
| `preferredWidth` | An integer from 240 to 1600, for a fixed pane. |
| `fixtures` | Data-only declarations: `{ id, label, description? }`. |
| `children` | Slug refs to child stories: `{ slug, label? }`. |
| `variants` | The named states. Each has a `title` and a `render`. |
| `notes` | Why the variant exists, or what to look at. |

A variant may also carry `id` (stable key) and `fixture` (a fixture id
declared in `fixtures`; a name that `fixtures` does not declare is
refused). Older `readableWidth`/`fill`/`defaultWidth` fields are not part
of this shape: a consumer migrating old story files normalizes them in
its own adapter (`fill: true` becomes `presentation: "fill"`,
`readableWidth: true` becomes `presentation: "fixed-pane"`, and
`defaultWidth` becomes `preferredWidth`, clamped to 240..1600).

## The render seam

`render` takes the root and the story context and returns a disposer or
nothing:

```ts
render: (root: Element, context: StoryContext) => void | Disposer
```

`StoryContext` carries the selected variant and the resolved fixture
payload in `context.fixture`. Fixture resolution is the CONSUMER's
business: the family passes the payload through untouched, and a
consumer with no payload registry passes the fixture id string.

## The module form

A story definition adapts to a story module, and a module can be written
directly:

```ts
import { storyModuleOf, defineStoryModule } from "arrow-components/stories";

const module = storyModuleOf(definition, { id: "store-card", kind: "component" });
```

The module shape is `{ descriptor, mount(root, context) }`, and its
handle is `ComponentHandle<StoryContext>`, aliased `StoryHandle`:
`update(context)` with a new variant disposes the previous render before
it renders the new one, `dispose` is idempotent, and `update` after
`dispose` is a silent no-op. An unknown `ctx.variant` is a `TypeError`,
not a silent first-variant fallback.

## A variant is a meaningful difference

**A variant is a state a user can reach, or a case a reviewer needs to see.**
It is not every combination of every prop.

```ts
// Wrong: a permutation, not a state.
"Size small": { render: (root) => mountCard(root, { ...base, size: "small" }) },
"Size medium": { render: (root) => mountCard(root, { ...base, size: "medium" }) },
"Size large": { render: (root) => mountCard(root, { ...base, size: "large" }) },

// Right: the states that behave differently.
"Available": { render: (root) => mountCard(root, { ...base, soldOut: false }) },
"Sold out": { render: (root) => mountCard(root, { ...base, soldOut: true }) },
```

If two variants render the same thing, they are one variant. If a variant
has no state behind it, it is a prop sweep and belongs in a test, not in a
story.

## Fixtures carry the props

The props live in a fixture, not inline in the story. The story is about
the STATE, and the fixture is about the DATA, and mixing them means
changing a prop means editing every story that uses it.

```ts
export const storeFixtures = {
  available: { name: "Field Notebook", price: 19, soldOut: false },
  soldOut: { name: "Field Notebook", price: 19, soldOut: true },
};
```

**The fixture is the reuse point.** A story file says "the sold out case",
the fixture says what the sold out case looks like, and a change to the
data changes every story at once. The `fixtures` list is the data-only
declaration the viewer shows; the payload registry beside it stays with
the consumer that owns the data.

## Views have stories too

A view is a story with a wider frame. The same shape, a different title
and a different canvas: `presentation: "component"` sits centred on a
canvas, `presentation: "fill"` fills the frame, and
`presentation: "fixed-pane"` pins a readable pane whose width comes from
`preferredWidth`. When `presentation` is omitted, a view defaults to a
fixed pane and a component to the centred canvas.

## Discovery and the viewer

Story discovery is owned by StoryViewer (`discoverStories`, from
`"arrow-storyviewer"`): it isolates an invalid module (reported, never
rendered), orders stories deterministically, and refuses duplicate ids
across a story and its child slugs. A story file is enough to appear.

The viewer shows the variant list, the notes, and the source path, and it
renders each variant in its own frame.

**Diagnostic isolation.** The StoryViewer shell CATCHES a render error and draws
an inline diagnostic in the canvas: one broken story does not take the
whole viewer down. A per-variant CHECK fails HARD at load: a story shape
that does not validate is isolated, reported, and never rendered. This is
a deliberate split, and it replaced the older rule that a throwing
variant took the viewer down with it. Looking at one broken story must
not hide every other story; a broken story shape is a bug the load
reports.

## Stories and the guard

The guard scans the stories directory as well as the source: name the
stories directory in the config's `scan_paths` so the scanner walks it
with the source.

A story is a template like any other, and a partial attribute value in a
story is the same runtime error as one in a component.

## The checklist

- [ ] The story shape is imported from the contract package, never re-declared.
- [ ] Every variant is a reachable state, not a prop permutation.
- [ ] The props live in a fixture, and every named fixture exists.
- [ ] Every variant has notes saying what to look at.
- [ ] The status is `live` only when the component is real.
- [ ] The stories directory is in the guard's scan path.
- [ ] Every variant renders without throwing.
