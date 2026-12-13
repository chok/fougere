---
'@fougere/compiler': minor
'@fougere/core': minor
'@fougere/schema': patch
'@fougere/cli': patch
---

`.fougere/fronds.generated.ts` states a signature the way you would by hand: `publish: { params: { id: Primary(Post), author: User }, output: Post }`. The compiler copies each type and leaves its meaning to core.

A type from another frond is read like any other, an alias of a port asks for the port (`type Log = Emit<LogLine>`), a parameter with a default needs no annotation (`limit = 10`), a branded primitive (`Cents`) is read as the primitive, and `Pick<Post, …>` and `Omit<Post, …>` are the entity cut to those fields, where `Omit` used to take the whole entity. On a surface serving a view, `Update<AuthorPublic>` takes the fields of the view: an update used to accept a field the view hides.

In a `fronds.ts` written by hand, a parameter that is an entity is the body without `input:` saying so, and a type no value stands for is written `{ raw: 'Map<string, number>' }`.
