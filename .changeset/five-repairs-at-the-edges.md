---
'@fougere/state-session': minor
'@fougere/cli': minor
'@fougere/adapter-graphql': patch
'@fougere/observability': patch
'@fougere/app': minor
'@fougere/vite': minor
'@fougere/next': minor
'@fougere/transport-http': patch
---

- **A session expires.** After 30 days without a visit, or after `session: { maxAge }` seconds; the rows go as new sessions open. `stateSession` gains an `expiresAt` column: run `fougere migrate --apply`. A row written before and never visited again keeps no date, and is yours to delete.
- **`fougere serve blog` listens on the port of its `url` only when that `url` is on this machine.** Behind a proxy it listens on `PORT`, else 4100. An `https://` url used to mean port 443.
- **`fougere serve --host 0.0.0.0`** listens beyond this machine, which a container of its own needs. It refuses to start without `FOUGERE_ROOT_KEY`: any caller would be trusted.
- **GraphQL answers an app that serves commands alone**, with one query field named `_empty`.
- **Observability loads on a Cloudflare Worker with no `flushMs: 0`**: the timer the runtime refuses at load is set at the first line sent.
- **`@fougere/vite` and `@fougere/next` read `conventions:`.** `withFougere(config)` now answers a promise, which Next awaits.
