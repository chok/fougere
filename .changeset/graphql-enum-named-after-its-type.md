---
'@fougere/adapter-graphql': patch
---

A GraphQL enum is named after the type of the entity whose field it is, and ends in `Enum` — `BlogAuthorStatusEnum` — so no type built beside it takes its name, and the input that writes the field shares it. An input took `SchemaStatus`, and two fronds declaring one entity name with different values fell back to `String`. `registerInput` takes an `owner`, the type whose enums it shares.
