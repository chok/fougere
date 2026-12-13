---
'@fougere/core': minor
'@fougere/compiler': minor
'@fougere/adapter-rest': patch
'@fougere/cli': minor
---

An object type written in a signature is judged like an entity: `send(input: { email: Member['email']; role: 'reader' | 'writer'; until?: Date })` refuses a missing `email`, an unknown property and a role out of the union, and hands `until` over as a `Date`. It reached the method as it was sent. One that holds something JSON cannot carry is still not checked, and the scan now says so (`input-unchecked`). OpenAPI names it after its operation, `SendInput`.

A `fougere` command refuses a flag it does not have, `fougere check --zut`, where it ignored it.
