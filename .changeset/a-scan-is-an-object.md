---
'@fougere/compiler': patch
---

- Two projects scanned at once in one process no longer mix what they found: the `vocabulary/` of one was given to the other.
- A view a handler is built on keeps its own name, `PostPublic`, in the generated `fronds.ts`, where it was cut again from its entity as a view with none.
- Importing `@fougere/compiler` loads TypeScript when a function of it is called. What it exports is unchanged.
