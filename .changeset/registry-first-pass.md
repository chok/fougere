---
'@fougere/registry': minor
'@fougere/core': minor
'@fougere/schema': minor
'@fougere/compiler': minor
---

A `vocabulary/` file registers its word and exports it: `export const slug = StringFormats.register('slug', …)`.

- Breaking: `term()` and the class `Term` are gone, `register` hands back what it is given. The export is what keeps the file in a build, so do not leave it out.
- Everything a `vocabulary/` file exports by name is listed in `fronds.ts`.
- `Registry.reloading` takes the reload alone: nobody read what it replaced, so the second parameter and the type `Replaced` are gone.
- A name asked of a registry that answers nothing says Fougere may be installed twice, and the command that shows it, instead of looking for the other copy.
