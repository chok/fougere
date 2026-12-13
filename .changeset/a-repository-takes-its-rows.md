---
'@fougere/core': minor
'@fougere/compiler': minor
'@fougere/workflow': patch
---

`Repository` and `Mirror` take their rows in their constructor, so `new PostRepository(storage)` works in a unit test. A subclass with no constructor changes nothing; one with its own asks for the rows and hands them over: `constructor(rows: Storage<Post>, private clock: Clock) { super(rows); }`. A `fronds.ts` written by hand states `deps: ['Storage<Post>']` where it wrote `repository: Post`, and `extends: 'Repository<Account, Ledger>'` beside it when the constructor asks for several storages. A refusal about a repository names its file again.
