---
'@fougere/core': minor
'@fougere/compiler': minor
---

A generic class of `services/` is built once per type it is asked for: `class Cache<T> { constructor(repository: Repository<T>) {} }` answers `Cache<Post>` with the repository of `Post` and `Cache<User>` with the one of `User`. It used to refuse the boot. In a `fronds.ts` written by hand, say the parameters TypeScript erases: `{ ctor: Cache, generics: ['T'], deps: ['Repository<T>'] }`.
