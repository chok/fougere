# Working in this application

Built with **Fougere**. This file is read by coding agents before they touch anything — it states
the few facts that change what they should write.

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

If the handler extends `Repository<Product>`, it IS that repository — `this.findById(id)`, `super.list()` —
and serves its five operations; do not ask for it in a constructor. The repository forwards the guarded
storage gestures:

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

## Checking your work

After every change to handlers, entities, Fronds, configuration, or topology:

1. Run `fougere check`.
2. Fix every deterministic error it reports before continuing.
3. Run the relevant tests, then run the project typecheck.
4. Before saying the work is done, run every test, the app split as `processes:` says included.

```bash
fougere check
__run__ test          # the app in one process: while you work
__run__ typecheck
__run__ test:all      # one process, then split, then the calls no test broke: before you are done
```

`fougere check` is the Fougere model barrier; tests and TypeScript come after it passes.
