---
name: arrow-css
description: Use when styling Arrow.js components, or when Arrow CSS is embedded in a host that has its own styles - prefix isolation between the toolkit and the host, scoping rules that beat a host's own selectors, the checks that catch orphaned and unscoped CSS, and the class-attribute versus classList conflict.
---

# Arrow CSS

Arrow renders HTML into whatever host it is given. The host may already
have styles: a site, a CMS theme, a plugin panel, a design system. This
is how to style Arrow without fighting the host.

## Prefix isolation

Every class the toolkit ships carries a prefix. The rule is one prefix per
layer, and the layers never share one:

| Prefix | Belongs to | Ships? |
|---|---|---|
| `oasbox-*` | The sandbox and lab chrome | Never, it is the harness |
| `oas-*` | The portable utilities and components | Yes, it is the product |
| The host's own | The host | Not yours |

A class that means the same thing in two layers is a class that breaks
when both layers are on one page. The prefix is what keeps them apart.

## Scoping beats a host's specificity

A host's stylesheet usually wins on specificity, not on order. A plain
`.button` loses to a host's `button:not(.clickable-icon)`. A scoped
selector wins:

```css
/* Loses: the host's rule is more specific. */
.button { background: var(--surface); }

/* Wins: the class and the element together beat the host's rule. */
.oas-frame button.oas-button { background: var(--surface); }
```

The rule is: **scope under the container class, and add the element type.**

## The checks

Three checks catch the CSS problems that a browser screenshot does not:

| Check | What it catches |
|---|---|
| Orphaned CSS | A class rule for a class that appears in no template. It is dead weight, and it is usually a renamed component. |
| Scope classes | A class in a component that is not under the container class it is supposed to be scoped by. |
| View imports | A view importing another view's internals, which makes the views impossible to move independently. |

**Orphaned CSS is worth checking for on every change.** A renamed
component leaves its old class rule behind, and the rule keeps applying to
whatever picked up the name.

## The class attribute and classList

A bound `class` attribute and a `classList` write on the same node fight
each other. The bound attribute owns the class on every render, so a
`classList` write is undone by the next render.

```ts
// Wrong: the bound class overwrites this on the next render.
el.classList.toggle("is-active");
```

```ts
// Right: the bound class owns it.
html`<div class="${isActive ? "is-active" : ""}"></div>`
```

The guard catches the common case, where a `classList` write lands on a
node found by a selector that holds a bound class. It cannot catch a
`classList` write on a node the template does not bind, and that case is
also the safe one: an unbound class is stable.

**The rule for a component that owns its own classes:** bind them. **The
rule for a component that inherits them:** do not touch them.

## Embedding: port the CSS, do not fight the host

When a component is embedded in a host, its CSS is namespaced at build
time rather than at runtime. Every class selector gets the prefix, and the
view's CSS is scoped under an ancestor:

```
.view-button        ->  .oas-view .view-button
.view-card          ->  .oas-view .view-card
```

The host's stylesheet and the component's stylesheet then coexist, because
they never name the same class.

## Embedding Arrow in a non-JavaScript host

A host that is not a JS app (a CMS theme, a WordPress plugin, a server
rendered page) gets the Arrow runtime inlined into its own fragment. The
runtime is self-contained, so the fragment stays portable: it can be
pasted anywhere, and it does not depend on a build step or on a
package manager.

**The trade is explicit.** An inline runtime cannot be upgraded without
replacing the fragment, and it is duplicated across every copy of the
fragment. When the host can serve a script, a hosted runtime build
enqueued once is better, and the inline copy is the fallback for the
pages that cannot do that.

## The checklist

- [ ] Every class the toolkit ships carries the toolkit's prefix.
- [ ] Host chrome classes and product classes use different prefixes.
- [ ] A custom rule is scoped under the container class and the element type.
- [ ] The orphaned-CSS check runs on every change.
- [ ] No node has both a bound class and a `classList` write.
- [ ] Embedded CSS is namespaced at build time, not patched at runtime.
