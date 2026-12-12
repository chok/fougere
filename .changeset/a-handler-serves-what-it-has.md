---
'@fougere/core': minor
'@fougere/schema': minor
'@fougere/compiler': minor
'@fougere/cli': minor
---

A handler serves its public methods, inherited ones included. To serve the five operations of an entity's rows, extend `Crud<Post>`, an ordinary class of `@fougere/core`; a handler extending `Repository<Post>` now serves every gesture of the rows, and the boot refuses those no request can carry — ask for the repository instead, `constructor(private posts: Repository<Post>)`. `Primary<Post>`, `Create<Post>` and `Update<Post>` (`@fougere/schema`) say what designates a row, what creates one and what changes one; `id: Primary<Post>` designates a post, and a plain `id: string` no longer does in `PostHandler`. A `fronds.ts` written by hand states such a handler with `crud(PostHandler, Post)`, where it wrote `{ ctor: PostHandler, repository: Post }`.
