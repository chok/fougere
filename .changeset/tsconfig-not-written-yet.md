---
'@fougere/core': patch
---

A Nuxt app whose `tsconfig.json` extends `.nuxt/tsconfig.json` starts after a clone: the module read that file before Nuxt had written it, and stopped on `File './.nuxt/tsconfig.json' not found`.
