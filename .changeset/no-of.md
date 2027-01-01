---
'@fougere/schema': patch
---

- Breaking: `of` is gone. What reads a field or its fields is built with `new`: `new Role(field)`, `new Lifecycle(field)`, `new Boundary(field)`, `new Visibility(fields)`, `new FieldSet(fields)`, `new InputValidator(fields)`, `new FieldValueValidator(field)`. The others say what they do: `Format.object(id)`, `Shapes.withoutNull(shape)` beside `Shapes.isNullable(shape)`, `EmbeddedFields.in(shape)`, `Cases.fromSchema(schema, row)`, `JsonSchemaValidator.for(schema)`, `Schema.fromFields({ fields })`.
