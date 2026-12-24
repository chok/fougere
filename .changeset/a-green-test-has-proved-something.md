---
'@fougere/testing': minor
'@fougere/adapter-graphql': minor
'@fougere/cli': patch
---

**A test that passes has proved something.**

- A fault, or an answer given for an operation, that no call would meet refuses the test as it starts: `faults: { 'price.total': down() }` did nothing when `price` ran in the same process, or when the name was mistyped. **A test that relied on it in silence now fails, naming the operation.**
- A load test counts a refusal as a failure: it travels in a `200`, which was all the script looked at. It sends the parameters an operation requires, leaves out one about a row until you write its id, and no longer calls what an announcement calls.
- `fougereTest()` runs the tests of the fronds where `conventions:` puts them, and keeps an `alias`, a `provide` and a `reporters` of yours beside its own.

`checkAll`, `checkContract`, `checkOutput` and `checkDoors` no longer fail an entity that holds: one with a unique or an immutable field, a key not named `id`, a `json(Line)`, a name ending like another's (`AltAuthor`, `Author`), or an operation that refuses with an error of its own.

- A neighbour answers a page as a page, and asks for the answer of an operation that gives no row, where it made one up.
- `refused(new SoldOut('No seat left'))` sends an error of your own; `refused('SOLD_OUT')` became an `INTERNAL_ERROR`, and no longer compiles.
- `reachableOps(app, given, remotes)` is `reachableOps(app, { given, remotes })`; `at` and `frondOf` are no longer exported.
- **GraphQL answers an operation returning `Promise<void>`**: it was published as always answering a row of its entity, so each call failed. `rootFieldOf(app, { address: 'post', op: 'list' })` names the root field of an operation, and `schemaOf(app)` takes an app without a cast.
