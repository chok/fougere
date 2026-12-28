---
'@fougere/container': minor
'@fougere/core': minor
'@fougere/defaults': minor
'@fougere/testing': patch
'@fougere/nuxt': patch
'@fougere/next': patch
'@fougere/react': patch
'@fougere/svelte': patch
'@fougere/oclif': patch
---

The container is one class, `Container`, where it was an interface, a class nobody could name and a function.

- Breaking: `createContainer` is gone, the function and the option of `createApp` and `bootApp`. `createApp({ fronds })` builds its container, `app.container` hands it over, and `new Container()` makes one apart.
- A new project no longer depends on `@fougere/container`.
- A frond that extends another no longer closes a value its parent was handed: closing the child closed it for the parent too.
- `extend()` copies nothing: a class the parent registers after it is built by the child too, with what the child registers.
- Breaking: `replace(name, …)` and `replaceValue(name, value)` are `register` and `registerValue` with `{ force: true }`.
- Breaking: `declare` and `declares` are gone: `frond.declaresPort(name)`, in `@fougere/core`, says whether an abstract class has a name.
- The types `Constructor` and `Lifetime` are no longer exported.
