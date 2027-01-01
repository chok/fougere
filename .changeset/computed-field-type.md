---
'@fougere/core': minor
'@fougere/compiler': minor
'@fougere/adapter-graphql': minor
---

- A computed field that answers an entity leaves out what the entity keeps from its callers: a `writeOnly` field went out on REST. One whose type cannot be read and holds such an entity refuses the boot (`answer-unmasked`).
- A computed field that answers an entity, a view or an object type has that type in GraphQL, where it was a `String`. A field a wrapper of `Present<Post>` adds is typed too.
- Breaking: in a `fronds.ts` written by hand, `fieldMeta` states `output`, written as an operation's: `{ name: 'tags', output: ['string'] }`, in place of `returnType`, `list` and `nullable`.
