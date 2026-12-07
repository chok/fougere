---
'@fougere/compiler': minor
'@fougere/cli': minor
---

In the handler named after an entity, a parameter carrying the name of its primary points at one row, whatever its type says: `PostHandler.publish(id: string)` answers `/posts/:id/publish`, like `id: Post['id']`. It used to answer `/posts/publish/:id`. An `id` that is not the post's takes another name, `authorId`.
