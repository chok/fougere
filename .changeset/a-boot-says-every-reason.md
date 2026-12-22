---
'@fougere/core': minor
'@fougere/defaults': minor
'@fougere/compiler': minor
'@fougere/adapter-sql': minor
'@fougere/adapter-graphql': minor
'@fougere/adapter-env': minor
'@fougere/auth-better': minor
'@fougere/app': minor
'@fougere/nuxt': minor
---

An app that does not start always says why the same way: every reason found, each with a code, what it is about and where to look. An entry of `fougere.config.ts`, a missing driver, two GraphQL types of one name or a value nothing sets used to be a sentence of their own over a stack.

- `BootError` replaces `BootRefusal`. `error.reasons` holds the reasons as data, and `error.message` reads `Fougere cannot start: 2 reasons.` where it read `Fougere boot refused: …`.
- `refusalOf(diagnostics, what)` is `BootError.refuse(diagnostics)`.
- `ProtocolType.built` answers `Reason[]` where it answered sentences.
