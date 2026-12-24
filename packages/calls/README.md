# @fougere/calls
> The dev panel: why a call was slow, where it broke, what it set off

```ts
// fougere.config.ts
platform: [log(), calls({ panel: 4400 })],
```

Each line is a call made from outside; picking one shows the operations it called, the statements it waited for and the lines
it wrote, with the time that is its own. A refusal names its fields, a failure the line of your project it comes from.

It watches what the process dispatches and takes part in none of it. Nothing is stored, the panel listens on `127.0.0.1` alone,
and `fougere logs` reads the same calls from every process of the project.

## Installation
```bash
pnpm add @fougere/calls
```

---

Part of [Fougere](https://github.com/chok/fougere) — one schema, a gradient from
monolith to distributed, the same user code.
Reference documentation: [the dev panel](https://fougere.dev/docs/run/dev-panel).
