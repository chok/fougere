---
'@fougere/adapter-graphql': patch
'@fougere/core': patch
---

A GraphQL enum is named after the type of the entity whose field it is — `BlogAuthorStatus` — and the input that writes the field shares it. Two types that would take one name — an entity `AuthorStatus` beside that field, or an operation `status` answering a type of its own — refuse the boot, naming both: the schema is built at boot, through a protocol's new `built(app)`, and kept for the requests. An input took `SchemaStatus`, and two fronds declaring one entity name with different values fell back to `String`. `registerInput` takes an `owner`, the type whose enums it shares.
