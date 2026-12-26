# transaction-frame — two writes that stand or fall as one

`Storage<T>` is the port whose every gesture is **one statement**, and one statement is
atomic in every engine. `Transaction<[…]>` is the port whose unit is a **block**.

```ts
constructor(private transaction: Transaction<[Account, Ledger]>) {}

await this.transaction.run(async ([accounts, ledger]) => {
  await accounts.update(from, { balance: debited.balance - amount });
  await accounts.update(to,   { balance: credited.balance + amount });
  await ledger.create({ id, from, to, amount });
});
```

Resolved by type, like `Storage<E>`, `Facade<H>` and `Emit<F>` — the type names the
subject, the container holds the realization. Nothing is registered, nothing is ambient:
the block is visible at the call site.

## Run it

```bash
pnpm -C demos/transaction-frame dev
```

Then uncomment `sources:` in `fougere.config.ts` and run it again. **The handlers are not
touched.** One line of boot output changes:

```
Transaction<[Account, Ledger]> — transaction, source 'db'
Transaction<[Account, Ledger]> — compensated: account in 'db', ledger in 'accounting' — no isolation
```

## What each realization gives

All-or-nothing, both times. On one engine the members are rebuilt over a real transaction
and the engine gives the unwind **and** the isolation. Across engines a transaction cannot
exist, so the frame records the before-image of every write and replays the inverses in
reverse order — the port has thirteen known gestures, which is what makes an inverse
derivable rather than declared:

```
create(x)      →  delete(x.id)
update(id, p)  →  update(id, before)      one read before
delete(id)     →  create(row)             one read before
upsertAll(p)   →  restore what was there, delete what was not
```

What is lost is the isolation, and case 2 shows it — a reader on its own connection,
asked from inside the block:

```
transaction   inside the block, ada is 800 — and an outside reader sees ada 900
compensated   inside the block, ada is 800 — and an outside reader sees ada 800
```

The boot says which realization it built rather than letting the author assume the
stronger one. That is the whole point of stating it out loud.

## Only what can be taken back (cases 4 and 5)

Inside `run()`, a write goes through what `run()` hands, `[rates, ledger]` here. Anything else is refused at the call,
because the frame could not take it back: a mirror writing its pages with rows of its own (case 4), a service writing
with its own repository, a call to another frond, an announced event. What lands outside Fougere — a payment, an email —
no frame sees: do it after `run()` returns.

```ts
await this.transaction.run(async ([rates, ledger]) => {
  await this.mirror.refresh();                    // refused: the mirror writes with rows of its own
  await rates.upsertAll(page);                    // taken back if the block throws (case 5)
});
```

A service whose writes must stand or fall as one opens its own `Transaction`: it is the one that knows the rule. Two of
them cannot be nested, and that refusal says what to write — one service owning both.

The rate a page overwrote comes back to its old value rather than being deleted, which is the half an `upsert` hides.

## What a frame refuses, at boot

| | |
|---|---|
| a member whose frond is in `remotes:` | it registers no storage here — nothing to record, nothing to undo |
| a member that is not an entity | a typo, whose only other symptom is a frame quietly one member short |
| a class listed beside the entities, `Transaction<[Item], [LineRepository]>` | a frame lists what its `run()` writes, and nothing else |

And at the call, in a compensated frame only: `upsert` on an entity that declares a unique
constraint besides its key. The inverse of an upsert is derivable exactly when the conflict
is the key; MySQL's `onDuplicateKeyUpdate` fires on any unique constraint, so the question
is asked of the declaration and never of the engine.
