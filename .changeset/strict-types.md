---
'@fougere/compiler': patch
'@fougere/core': patch
---

The `fronds.generated.ts` written from a scan imports `ErrorCode` only when an operation refuses something, so a project with `noUnusedLocals` compiles. A malformed `FOUGERE_GRANT` is named, where it failed on a JSON error.
