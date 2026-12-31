---
'@fougere/schema': minor
'@fougere/core': minor
'@fougere/adapter-graphql': minor
'@fougere/adapter-sql': minor
'@fougere/app': patch
'@fougere/cli': patch
'@fougere/admin': patch
'@fougere/testing': patch
'@fougere/compiler': patch
'@fougere/auth-better': patch
---

- Breaking: an axis is read with the words of its declaration. `Role.of(field).isPrimary()` is `.primary`, `isUnique()` is `.unique`, `isIndexed()` is `.index`, `isReference()` is `.relation?.kind === 'one'`, `target` is `.relation?.to()`. `Lifecycle.of(field).immutable()` is `.update === 'forbidden'`, `generator()` is `.create?.generate`, `literal?.value` is `.create?.value`. `Boundary.of(field).readOnly()` is `.in === 'closed'`, `writeOnly()` is `.out === 'closed'`.
- Breaking: `vocabulary()` is `rule()`, and its type `FieldWord` is `Rule`. `Boundary.forShape()` and `Boundary.declared()` are gone.  A package that adds an axis may also write `field.withRule(name, changes)`.
- Breaking: an entity has one `primary()`. A second one is refused as the entity is written; SQL alone made a composite key of the two, and no other source could read it. For a pair that must not repeat, write `unique: [['userId', 'groupId']]`. Two fronds giving one shared table two different primary fields refuse the boot (`table-contradicted`).
- Breaking: `applyCreate(fields, input)` is `new RowLifecycle(fields).create(input)`, and `applyUpdate(fields, patch)` is `.update(patch)`.
- An object inside a field, `json(Line)`, is judged as an entity: a conversion or a text format named by one of its fields was ignored, and is applied. Its refusals say `Required` and `Unknown field`, as those of a row do.
- A key an object inside a field does not name is no longer sent back to a caller.
- `Post.extend({ note: text })`, the parentheses forgotten, is refused under the name of the field; it was accepted, and the first call failed.
- GraphQL no longer offers a field the server fills, `created()`, which it refused each time.
- A field that takes `null`, left blank in a terminal or in GraphQL, is sent as `null` to create a row; it was refused as `Required`.
- `field.canBeEmpty()` says whether a person may leave it blank.
- A minimum above its maximum is refused on any field, not only on one made by `text()`, `number()` or `list()`. An option a word does not know is refused as `Unknown option 'mx'`.
- `readOnly` and `writeOnly` are heard at a position of a list (`prefixItems`) and in a dictionary (`additionalProperties`), where a hidden field went out.
- A text format replaced while the process runs is applied to the fields already used.
- Breaking: an entity in a field, `json(Line)`, is filled like a row: its `primary()`, `created()`, `updated()` and defaults, when it is new. A caller may no longer send a `created()`, an `updated()` or a `many()` of it, and `Create`, `Update` and `Insert` say so. The description of an entity holding such a field changes: freeze it again.
- A row changed with the entities it holds sent back keeps what the server wrote in them, a `readOnly` field and a `created()`, which were lost: a line is known by its `primary()`, and what is not sent of it stays.
- An `immutable()` field of a line that is there is refused in a change, and an `upsert` keeps of a line what an `update` keeps.
- The boot names each `unique()` and `ref()` of an entity kept in a field, which nothing enforces there (`rule-inside-a-field`).
- A form, a terminal and GraphQL ask for a key nobody makes, `slug: primary(text())`.  A form opened on a row sends the entities it holds back without what the server writes.
- `.declares({ index })` keeps the `unique` groups the entity had.
- Two entities whose names differ by a capital are told apart when read from a card.
- A value with a conversion of its own (`boundary: { in: { decode } }`) is converted once, where a caller sends it: it was converted again before being stored, so 1099 cents were kept as 0.1099. A decoder no longer has to know a value it made. A filter is converted the same way, `?price=1099`.
- In a change, a line that carries its key may be sent in part. Two items of a list under one key are refused, `Given twice`.
- A text format is checked in a list, `list(text({ format: 'slug' }))`, and a date that is none is refused there instead of failing.
- Whether an entity in a field is new or there is told by the row that is stored, by its key, a date included: `immutable()` holds in a change whoever writes the key. One that says no key is asked for whole.
- A filter whose value cannot be converted is refused.
- A field the server fills is asked of the server in an entity kept in a field too: left out, it was stored missing. An `immutable()` field that is hidden is refused even when its value is the same.
- An operation that states no output is refused when an entity of the app keeps a field from its callers at any depth, `json(Box)` included.
- The default of a field that holds an entity is filled like one that is sent.
