---
'@fougere/adapter-graphql': minor
---

Cases where GraphQL published or answered something else than the operation does:

- Two fronds that declare an entity under one name no longer read each other's rows when one query follows a relation of both.
- The children of an entity are found whatever its primary key is called; they were always empty unless it was `id`.
- A date inside a `json(Line)` or a `list(date())` is written as ISO, as one at the top level is, where it was a number of milliseconds.
- An operation answering `Page<PostCard>` publishes a page of `PostCard`, beside a `list` or without one; without one, the app refused to start.
- A parameter is published as what it is: `number` is a `Float`, `string[]` a list. **A document that declares `$price: Int!` for one now declares `Float!`.**
- An operation taking `Update<Post>` asks only for what changes, and no longer offers `id`, whatever it is called.
- An operation called `update` that takes a whole `Post` now asks for all of it.
- A `list()` inside a `json(Line)` is published as a list; it was a text, and reading it failed.
- A `many()` whose target is served without a `list` is left out of the type, where asking for it failed.
- When two operations have one root field, the refusal gives a line the boot accepts: `operations: { 'chapter.ofBook': { graphql: '…' } }`.
- **A field its entity requires is published as required**: `title: String!`, where only dates and lists were. A client that generates its types no longer has to check for `null`. A handler that leaves such a field out of its answer is told so by GraphQL, and the row around it becomes `null`: answer a view, `Post.pick('id', 'title')`, for a row that is not whole.
