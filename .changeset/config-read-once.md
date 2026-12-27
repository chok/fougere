---
'@fougere/cli': patch
---

`fougere dev` and `fougere serve` read `fougere.config.ts` once. A config importing an entity stopped `serve`, and one registering a transport or a source stopped `dev`.
