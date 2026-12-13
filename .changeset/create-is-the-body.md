---
'@fougere/core': patch
'@fougere/compiler': patch
---

`Create<User>` is always what the request sends: in a frond with a `Collect<User>`, `create(input: Create<User>)` — a `Crud<User>` included — was handed the caller instead of the body. A `frond.config.ts` importing a class of the project, as `operations: { 'post.list': { handler: OtherHandler } }` asks for, loads outside a test.
