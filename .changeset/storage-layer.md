---
'@fougere/core': patch
'@fougere/adapter-sql': patch
---

- What a list answers of its page is one object, `ListPage`, which the SQL storage and the ones kept by key both read: `page: 0` is the first page on every engine, where Postgres refused a negative offset.
- Breaking: `ListPage` replaces `pagesByKey`, and `isChange` is gone: `typeof input === 'function'` says it.
- Breaking: the gestures of a storage take no `{ select }`: memory and files ignored it. `posts.output(PostCard).findById(id)` reads through a view on every source.
