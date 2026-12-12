---
name: arrow-component-contract
description: Use when writing or changing an Arrow.js component that other code mounts, updates or disposes - the mount/update/dispose handle contract, the static component contract, the host slot pattern for composed views, and when a component takes reactive state instead of an update handle.
---

# The Arrow component contract

Arrow templates are callable. Mounting one does not return a disposer, so a
component that other code owns has to hand back its own lifecycle. This is
the contract every Arrow component follows, and it is the one thing worth
getting right before the rest of the component.

## The handle

A component that can be updated returns a handle with two methods:

```ts
export interface ComponentHandle<T> {
  update(next: T): void;
  dispose(): void;
}
```

`update` takes the next props. `dispose` releases everything the component
owns. Both are safe to call more than once, and `update` after `dispose` is
a no-op rather than an error.

A story variant's handle is this contract with the story context:
`ComponentHandle<StoryContext>`, aliased `StoryHandle` in the story
contract. One handle type, whatever the component is called.

A component that never changes returns the disposer alone:

```ts
export function mountStaticThing(root: Element): () => void {
  template(root);
  return () => root.replaceChildren();
}
```

## Mounting

```ts
import { html } from "@arrow-js/core";

export function mountMetricCard(
  root: HTMLElement,
  initial: MetricCardProps,
): ComponentHandle<MetricCardProps> {
  const template = html`
    <div class="metric-card">
      <span class="metric-label">${initial.label}</span>
      <span class="metric-value">${initial.value}</span>
    </div>
  `;

  let disposed = false;
  let props = { ...initial };

  template(root);

  function update(next: MetricCardProps): void {
    if (disposed) return;
    props = { ...next };
    // Mutate the retained elements, or assign to reactive state.
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    // Detach listeners, clear observers and timers, stop watches.
    root.replaceChildren();
  }

  return { update, dispose };
}
```

**The three things a dispose must do**, every time:

1. Stop what keeps running: timers, observers, intervals, watch stops.
2. Detach what listens: event listeners, subscriptions, abort controllers.
3. Empty the root: `root.replaceChildren()`.

A dispose that misses the first two leaves a leak that survives the mount.
A dispose that misses the third leaves nodes that a later mount appends to.

## Copy the props, do not retain the caller's object

```ts
let props = { ...initial };
```

`reactive(props)` mutates the CALLER's data. Copy first, then mutate the
copy.

## A disposed component answers nothing

After `dispose`, the component must not answer. A late `update` is ignored.
A pending promise that resolves after the dispose must not touch the DOM:

```ts
async function refresh(): Promise<void> {
  const data = await fetchIt();
  if (disposed) return;
  render(data);
}
```

The `if (disposed) return` after every await is not defensive noise. It is
the difference between a component that can be unmounted and one that
cannot.

## The host slot pattern

A view that composes other components needs slots the children mount into.
A static shell declares them, and each slot is a mount boundary:

```ts
export function mountLinkHubView(root: HTMLElement): () => void {
  const template = html`
    <main class="site-main">
      <header data-profile-header></header>
      <section data-sections></section>
      <footer class="site-footer">${SITE_CONFIG.footer}</footer>
    </main>
  `;

  template(root);

  const header = host(root, "[data-profile-header]");
  const sections = host(root, "[data-sections]");

  const dispose = [
    mountProfileHeader(header),
    mountSections(sections),
  ];

  return () => {
    dispose.forEach((fn) => fn());
    root.replaceChildren();
  };
}
```

**The host lookup is scoped to the component's own root.** A query against
a shared page-level host picks up the FIRST match on the page, so every
instance gets the first one's slot. Query inside the root the component
mounted.

**Getting the element out of a template.** A template call with no parent
returns a fragment, not an element. The slot needs an element, so take the
fragment's child:

```ts
function hostElement(fragment: DocumentFragment): HTMLElement {
  const element = fragment.firstElementChild;
  if (!(element instanceof HTMLElement)) throw new Error("Failed to build the host element");
  return element;
}
```

**One stable container per section.** A slot that renders two different
shapes depending on state is a slot that has to be torn down and rebuilt,
and the rebuild loses whatever the DOM was holding. Render one shape and
toggle what is inside it.

## When a component takes reactive state

Reactive state is for a state TRANSITION, not for props.

```ts
const state = reactive({ busy: false, message: "" });
```

A component that only receives props should take an `update` handle. A
component that has a genuine state machine (a busy button, an open panel, a
filter) should use reactive state.

**Never** put a DOM node, a class instance, or a function in reactive
state. Reactive state holds values, and it holds them across renders, so a
node in it keeps its identity when the template expects a new one.

**Never** call `reactive()` on the caller's props object. Copy it first.

**Reactivity is opt-in, and it has a test burden.** The default for a
static publishing surface is a static template plus imperative updates.
Reactivity earns its place only for a proven state transition, and the
proof is a test that shows:

- a focused input keeps its focus across the transition
- a stateful row keeps its identity, so a re-render does not reset it
- a filter does not misattach state from one row to another
- an async that resolves after a dispose touches nothing

A component with reactive state and no such test is a component whose
behaviour under transition is unknown.

## The review checklist

- [ ] Returns a handle or a disposer, whichever fits.
- [ ] `dispose` stops timers and observers, detaches listeners, empties the root.
- [ ] `dispose` is idempotent, and `update` after it is a no-op.
- [ ] Every `await` is followed by a disposed check.
- [ ] Props are copied, not retained.
- [ ] Reactive state holds values only.
- [ ] Host queries are scoped to the component's own root.
- [ ] A slot renders one shape, not two.
