---
name: arrow-router
description: Use when wiring, reviewing or debugging navigation with the family router - Navigo 8.11.1 matching, route resolution ownership and the RouteResolution union, explicit onNotFound reasons, the TransitionContext.isCurrent() stale-transition rule, the link interception and exclusion rules, and start/destroy lifecycle semantics.
---

# Routing

The router is a focused wrapper over Navigo 8.11.1, pinned at that
version. It owns matching, history, and link interception. It never
mounts or disposes views: it hands the consumer a resolved target and
the consumer owns what that target renders.

```ts
import {
  createRouter,
  type RouterOptions,
  type RouterBundle,
  type RouteResolution,
  type TransitionContext,
  type NavigateOptions,
} from "arrow-router";
```

## Route resolution ownership

Every matched path goes through the consumer's `resolve(path, params)`,
which answers with the resolution union and nothing else:

```ts
type RouteResolution<T> =
  | { kind: "route"; target: T; canonicalPath: string }
  | { kind: "not-found"; path: string; reason: RouteNotFoundReason };
```

`RouteNotFoundReason` is `"unknown"`, `"malformed"` or `"disabled"`, and
`onNotFound(path, reason)` receives it explicitly.

- A route whose `canonicalPath` differs from the current path is
  canonicalized first: the router replaces the history entry
  (`replaceState`) and resolves again. `onRoute` is NOT called for the
  non-canonical form. Canonicalization first, route second.
- A not-found NEVER calls `onRoute`. It calls `onNotFound`, always with a
  reason. The underlying matcher's own no-match case reports `"unknown"`.

```ts
// Wrong: routing on a path you have not classified.
onRoute: (target) => show(target) // where did "disabled" go?

// Right: the resolution says which world the path is in.
resolve: (path) =>
  isDisabled(path)
    ? { kind: "not-found", path, reason: "disabled" }
    : { kind: "route", target: targetFor(path), canonicalPath: canonical(path) },
onNotFound: (path, reason) => showNotFound(path, reason),
```

## Stale transitions

`onRoute(target, transition)` receives a `TransitionContext`:

```ts
interface TransitionContext {
  isCurrent(): boolean;
}
```

A newer transition stales every earlier context, and `destroy()` stales
all of them. Any async work a transition starts (fetches, timers,
renders after an await) must check `transition.isCurrent()` before it
touches the page and abandon silently when it is false:

```ts
// Wrong: a slow response lands on whatever page is current now.
onRoute: (target, transition) => {
  load(target).then((data) => show(target, data));
},

// Right: a stale transition touches nothing.
onRoute: (target, transition) => {
  load(target).then((data) => {
    if (!transition.isCurrent()) return;
    show(target, data);
  });
},
```

## Link interception and exclusion

A document-level click listener routes in-app links. The predicate
(`shouldInterceptClick`) intercepts a plain left click on a same-origin
anchor and nothing else. It NEVER intercepts:

- a modified click (meta, ctrl, shift, or alt held) or a non-left button,
- an event whose `defaultPrevented` is already true,
- `target` other than `_self`, a `download` attribute, or `rel=external`,
- hash-only hrefs and `javascript:` hrefs,
- cross-origin hrefs,
- any path the caller's `isExcludedPath` claims (an API prefix, a file
  endpoint, anything that is not a page).

Anchors meant for in-app navigation carry `data-navigo`, and
`updatePageLinks()` is called after the DOM changes so newly rendered
links are covered.

## Lifecycle

- `start()` and `destroy()` are both idempotent. Calling either twice is
  not an error and changes nothing the second time.
- `destroy()` removes the click listener, stales every transition
  context, destroys the underlying matcher, and clears the current
  target: `getCurrentTarget()` returns null afterwards.
- `navigate(path, options?)` dispatches through the same resolution path
  as a URL change. There is no second routing code path.

## What the router does not own

View mounting and disposal, page metadata, static generation, and
deployment are all outside this package. The router's `onRoute` gives the
consumer a target and a transition context; the consumer's controller
mounts the view for the target and disposes the previous one.

## The checklist

- [ ] Every path is classified by `resolve`: route with a canonical path,
      or not-found with a reason.
- [ ] `onNotFound` handles every reason it can receive.
- [ ] Every async continuation after `onRoute` checks `isCurrent()`.
- [ ] Excluded paths are declared in `isExcludedPath`, not special-cased
      in the view.
- [ ] `destroy()` runs on teardown, and late async work survives it
      without touching the DOM.
