---
'@fougere/core': patch
'@fougere/cli': patch
'@fougere/defaults': patch
'@fougere/compiler': patch
'@fougere/app': patch
'@fougere/nuxt': patch
---

**Two entities may name each other, `ref()` on one side and `many()` on the other**: `fougere migrate` refused them with `reference-without-source`, and other commands and hosts could say that no field pointed back. Their files import each other, and each read an object around the other's class. If you set up `jiti` yourself, use `JITI_OPTIONS` of `@fougere/core/node`.
