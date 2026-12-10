---
name: arrow-stories
description: Use when building or reviewing Arrow.js components through stories - the story definition shape, what a variant means and does not mean, fixture-backed props, the viewer contract, and how a story proves a component rather than decorating it.
---

# Stories

A story is a component rendered with chosen props, in a shape a person can
look at. It is a way of seeing a component's states, and it is the place
where the states are named.

## The shape

```ts
import { defineStories } from "../../tools/viewer/stories.js";
import { mountStoreCard } from "../../src/components/StoreCard.js";
import { storeFixtures } from "../fixtures/store-fixtures.js";

export default defineStories({
  title: "Components / Store Card",
  description: "A purchasable product: the name, the price, and the buy button.",
  status: "live",
  variants: {
    "Available": {
      notes: "The normal case. The button is enabled.",
      render: (root) => mountStoreCard(root, storeFixtures.available),
    },
    "Sold out": {
      notes: "The product is sold out, so the button is disabled and says so.",
      render: (root) => mountStoreCard(root, storeFixtures.soldOut),
    },
    "Busy": {
      notes: "A checkout is in flight. The button is busy and cannot be pressed again.",
      render: (root) => mountStoreCard(root, storeFixtures.busy),
    },
  },
});
```

| Key | What it is |
|---|---|
| `title` | Where the story sits in the viewer, as a path. |
| `description` | One line saying what the component is. |
| `status` | `live` or `draft`. A draft story is not a promise. |
| `variants` | The named states. Each has an id, a title, and a `render`. |
| `notes` | Why the variant exists, or what to look at. |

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
  available: { name: "Modal Production Operator Kit", price: 29, soldOut: false },
  soldOut: { name: "Modal Production Operator Kit", price: 29, soldOut: true },
};
```

**The fixture is the reuse point.** A story file says "the sold out case",
the fixture says what the sold out case looks like, and a change to the
data changes every story at once.

## Views have stories too

A view is a story with a wider frame. The same shape, a different title
and a different canvas: a component sits centred on a canvas, a view fills
the frame.

## The viewer

The viewer discovers the stories by glob, so a story file is enough to
appear:

```
stories/components/*.stories.ts
stories/views/*.stories.ts
```

The viewer shows the variant list, the notes, and the source path, and it
renders each variant in its own frame. A variant that throws takes the
viewer down with it, which is the point: the story is a smoke test that
runs every time somebody looks at the page.

## Stories and the guard

The guard scans the stories directory as well as the source:

```
node tools/arrow-guard/cli.mjs src stories
```

A story is a template like any other, and a partial attribute value in a
story is the same runtime error as one in a component.

## The checklist

- [ ] Every variant is a reachable state, not a prop permutation.
- [ ] The props live in a fixture.
- [ ] Every variant has notes saying what to look at.
- [ ] The status is `live` only when the component is real.
- [ ] The stories directory is in the guard's scan path.
- [ ] Every variant renders without throwing.
