---
"@fougere/admin": minor
"@fougere/core": minor
"@fougere/app": minor
"@fougere/nuxt": minor
"@fougere/vite": minor
"@fougere/auth-better": minor
"@fougere/transport-http": minor
"@fougere/cli": minor
"@fougere/defaults": patch
---

**The admin panel is served by the app.** `fronds: { admin: { extends: '@fougere/admin' } }` and a class extending `Admin`, which says who may enter, are the whole of it: `/admin` answers in every host, and the project installs neither React nor a bundler. The lists have a search and filters, name a row where they printed its key, and an operation is asked every parameter it takes, on the row or above the list.

- `<FougereAdmin>` stays, from `@fougere/admin/react`: `extensions` is `resources`, `resourceComponents` is `pages`. The facets, the editorial dashboard and its widgets, the topology page, `@fougere/admin/frond` and `AdminAccess` are gone; the `Shape` tab of `@fougere/calls` draws the fronds.
- `fougere new --app admin` is gone with the app it wrote.
- **An extension may answer under a path** in every host, `mount: { path, answer }`. The sign-in of `@fougere/auth-better` is one, so `/auth` answers under `fougere dev`, Express and Vite, where only Nuxt served it.
- **A page's call reads its session under `fougere dev` and `serve`**, as under any other host. A process that takes signed calls only still refuses the rest.
- **The card a page reads holds the fronds another process runs**; it left them empty. A parameter that names a row says which, `identifies`.
- A request beside the calls that fails is a `500`; it stopped the process.
- `new FieldLabel(…).label` is `Deliver at`, not `DeliverAt`, and a form field carries its `description` and `list` when it holds several values.
- **A Nuxt app built with its packages bundled starts again when a frond runs elsewhere**: the build dropped the `http` transport, `Unknown transport 'http'`.
