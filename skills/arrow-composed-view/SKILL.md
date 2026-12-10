---
name: arrow-composed-view
description: Use when building an Arrow.js view that is made of other views or components - the static shell and host slots, the one-shape-per-slot rule, the disposer collection, the static-versus-reactive decision, and the tests a view needs before it is done.
---

# The composed view

A view is not a component. A component renders one thing and hands back a
lifecycle. A view is the page: a static shell, a set of slots, and a
disposer for everything mounted into them.

## The shape of a view

```
static shell (one template, mounted once)
  └── host slots (data-* attributes, empty)
        └── components mounted into the slots
```

The shell is static because the page's structure does not change. What
changes inside a slot is that slot's business.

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

  const dispose: Array<() => void> = [];

  dispose.push(mountProfileHeader(host(root, "[data-profile-header]")));
  dispose.push(mountSections(host(root, "[data-sections]")));

  return () => {
    dispose.forEach((fn) => fn());
    root.replaceChildren();
  };
}
```

**The disposer collection is the view's whole ownership story.** Every
thing mounted into the view is in that array, and the view's disposer
disposes all of them. A component mounted into a slot and not added to the
array is a leak that survives the view.

## The host lookup is scoped to the view's root

```ts
function host(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Failed to mount the section: ${selector}`);
  return element;
}
```

A query against the document, or against a host that holds every slot on
the page, picks up the FIRST match. Every view then gets the first view's
slot, and the page renders the first view's content in all of them.

## One shape per slot

A slot renders one kind of thing. If a slot renders a list in one state
and a single item in another, the template has to be torn down and rebuilt
between states, and the rebuild loses whatever the DOM was holding: the
scroll position, the focus, an open disclosure, a selected row.

```ts
// Wrong: two shapes, so the slot is destroyed and rebuilt.
${items.length > 0 ? html`<ul>...</ul>` : html`<p>Nothing here.</p>`}

// Right: one shape, and the contents change.
${items.length > 0
  ? items.map((item) => html`<li>...</li>`)
  : html`<li class="empty">Nothing here.</li>`}
```

## Sections are data, not branches

A view with a section per kind of content ends up with a switch statement
that grows with every new section. A list of section descriptors keeps the
loop in one place:

```ts
for (const section of sections) {
  switch (section.id) {
    case "builder-notes": {
      dispose.push(mountBuilderNotes(host(root, "[data-builder-notes]"), section));
      break;
    }
    case "github-fieldwork": {
      dispose.push(mountFieldwork(host(root, "[data-fieldwork]"), section));
      break;
    }
  }
}
```

The switch is still a switch, but the mounting, the disposal and the
collection are in one place, and adding a section is one case and one
element in the shell.

## Static or reactive: the decision

**A static publishing surface defaults to a static template plus imperative
updates.** The page's data is known at build time, the page does not fetch
at runtime, and a reactive tree buys nothing.

**Reactivity is opt-in, for a concrete state transition, and it carries a
test burden.** The burden is what makes it a decision rather than a
preference:

| The transition needs | The test proves |
|---|---|
| A focused input keeps its focus | Focus survives the re-render |
| A stateful row keeps its identity | The row is not recreated, so its state is not reset |
| A filter changes what is listed | A row's state does not move to another row |
| An async resolves after a dispose | Nothing is touched after the dispose |

**One reactive component in a mostly static view is the normal case.** It
is a button that goes busy while a checkout runs. It does not make the
page reactive.

**Reactive state holds values.** A DOM node, a class instance, or a
function in reactive state keeps its identity across renders, which is
exactly what a template does not expect.

## The tests a view needs

- [ ] Every component mounted into a slot is in the disposer array.
- [ ] Disposing the view twice is safe.
- [ ] The view's disposer leaves the root empty.
- [ ] A host query that matches nothing fails loudly, naming the selector.
- [ ] Two views on one page each get their own slots.
- [ ] Every reactive subtree has its transition test.
- [ ] No slot renders two different shapes.
