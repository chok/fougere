---
'@fougere/core': minor
'@fougere/compiler': minor
---

What a class is built on is written as values, `extends: [Collect, User]` for `class CurrentUser extends Collect<User>`. In a `fronds.ts` written by hand it replaces `collects:`, `presents:`, `view:` and the text `extends: 'Repository<Post>'`. The type a constructor asks for is the key it is given under: `RankedStorage<Card>` used to be read as `Storage<Card>` and now refuses the boot unless something provides it. `Repository<PostCard>`, a view, is answered by the rows of `Post` wherever `PostCard` is declared, where it had to sit in the handler's own file.

What a collector refuses is written by method, `errors: { missing: [ErrorCode.UNAUTHORIZED], collect: [ErrorCode.FORBIDDEN] }`, in place of `refuses:` and `collecting:`.
