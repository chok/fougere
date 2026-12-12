# Working in this application

@AGENTS.md

Built with **Fougere**. `AGENTS.md`, imported above, says how to write and check each part; this file
states the few facts of the model that change what an agent should write.

## One declaration, everything derives

A field belongs to its entity and to nowhere else. Adding it there alone produces the SQL column,
the validation, the input contract, the write and the output shape. Additive storage changes need no
hand-written migration; renames, removals and type changes still do. No DTO or permitted-params list
needs to stay in step.

```ts
// fronds/<frond>/entities/Product.ts — and nothing else
sku: text({ min: 3, max: 32 }),
```

Two consequences worth stating, because they are what makes it hold:

- **An input view derives from the entity** — `Order.omit('id', 'status').extend({ items })`, never
  a parallel entity that repeats the same fields. A field added to the entity is then accepted
  without touching the view.
- **A handler writes what the input carries** (`{ ...attributes }`), it does not enumerate its
  fields — otherwise a new field is validated, then silently not written.

If you are about to write the same constraint in two places, you have missed the derivation.

## A surface is a facade, never a logic

Every facade goes through the handler **façade**, which is where validation sits: unknown-key refusal,
collectors. A resolver or route you wire yourself against the storage — or worse, against the database —
is a second facade with no validator behind it, and the rules declared in the entities stop applying there.

Before adding a surface, reach for its **projection**:

| surface | the call |
|---|---|
| REST, GraphQL, the call envelope | `answer(app, request)` — `@fougere/app/answer`, the door read off the path |
| a GraphQL schema of your own | `registerAll(builder, app)` then `graphqlDoor(builder.toSchema())` — `@fougere/adapter-graphql` |

Hand-writing the types (`buildSchema`, raw SDL, one Pothos resolver per field) rebuilds what the
projection already derives, and drops the validator on the way. `registerType` / `registerOperations`
exist to add what a projection cannot derive — never to replace it.

## Reading data

Storage is reached through a repository. Never inject `Storage` directly into a handler,
presenter or collector — the boot refuses it. With no repository file, ask for the default shape:

```ts
import type { Repository } from '@fougere/core';
import Product from '../entities/Product.js';

constructor(private products: Repository<Product>) {}
```

A handler serves its public methods, inherited ones included. To serve the five operations of
Product's rows as they are, extend `Crud<Product>`; it asks for `Repository<Product>` itself. A handler
never extends `Repository<Product>`: it would serve every gesture below. The repository forwards the
guarded storage gestures:

```
list(options?)        every row — `options.where` filters, plus paging and sorting
findById(id)          one row by id
findBy(criteria)      one row by criteria      — findBy({ email })
findAllBy(criteria)   every row of a criteria  — findAllBy({ order_id }) IS a one-to-many relation
create / update / delete
```

Read a relation with `findAllBy`. Never read a whole table to filter it in memory.

When a query deserves a domain name, add `services/ProductRepository.ts` with
`class ProductRepository extends Repository<Product>`, put the query there, and inject
`ProductRepository`. A repository is registered as a provider and remains the only route to storage.
