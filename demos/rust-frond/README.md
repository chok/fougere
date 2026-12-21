# rust-frond — a Frond outside TypeScript

A `telemetry` frond written in Rust, consumed by TypeScript that knows none of its
entities. There is **no** `class Sensor extends entity({...})` anywhere in this repo:
the declaration lives in `src/main.rs`.

```bash
cargo run --release     # the Rust frond, :4200
pnpm dlx tsx consumer.ts     # the TS consumer, in another terminal
```

## What it proves

The frond honours two contracts, and both are JSON:

1. **the wire** — `POST /_fougere/call`, JSON-RPC 2.0, `method = "address.op"`,
   `params` = the InvocationContext. See `packages/transport/http/src/jsonrpc.ts`.
2. **the map** — `rpc.discover` returns what it hosts, schemas included.
   See `RPC_ADDRESS` in `packages/core/src/wire/call.ts`.

Everything else belongs to it: the language, the storage, the validator.

The moment that counts is step 3 of the consumer. `Card.toSchema()`
(`packages/schema/src/projection/card/Card.ts`, `toSchema`) rebuilds a **live** schema from
the map, and the consumer, by calling it, has the TS validator refuse a payload before any
network:

```
✗ couleur  — Unknown field
✗ celsius  — 250 is greater than 80.
✗ checksum — Read-only
✗ label    — String is too short (1 < 2).
```

Those messages come from `@cfworker/json-schema`, on the TS side, applied to rules that
no line of TypeScript declares. "The truth travels, the realization varies" — literally.

A call through the app's facade does not do this on its own: the process that sends a call
judges its state, never its input, and the frond that receives it is the one that keeps its
rules — here, the Rust code. Judging with the map is the consumer's choice.

## The 4 axes on the wire

`shape` IS JSON Schema, at the top level of the field. The other three live under
`x-fougere`:

| axis | in `src/main.rs` | effect on the TS side |
|---|---|---|
| `role.primary` | `id` | excluded from `Visibility.input` |
| `lifecycle.create: 'now'` | `recordedAt` | excluded from `Visibility.input`, stamped by Rust |
| `lifecycle.create: {generate}` | `id` | not required at creation |
| `boundary.in: 'closed'` | `checksum` | `Read-only` if a client supplies it |

## In a real project

- **The types.** `Card.toSchema()` rebuilds the validator at runtime. For `sensor.label` typed in the
  editor, `fougere sync` writes the frond's contract from its card.
- **The card.** It is written by hand here (`sensor_card()`). A `#[derive(Entity)]` on the struct,
  with `schemars` underneath, would derive it.
- **A relation or a custom generator** travels by its name, as in any card.

## Why the consumer calls `rpc.discover`

An app does not have to: the remote router
reconstructs each entity's schema at discovery time and `App.schemaFor(entity)` serves it
(`core/src/boot/remote.ts`, `createRemoteRouter` ; `core/src/boot/bootstrap.ts`, `schemaFor`). The explicit call is kept here
because it is the demo's subject: showing the map arrive, and the validator being rebuilt
from it. An app would ask `schemaFor`.
