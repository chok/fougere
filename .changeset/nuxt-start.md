---
'@fougere/nuxt': minor
'@fougere/app': minor
'@fougere/core': minor
---

Under Nuxt, a sign-in served elsewhere than `/auth` and the page of an extension listed in `platform:` answer, in development and once built. `nuxt dev` starts again when `fougere.config.ts` changes or a frond is added. A page asks for the session only when somebody is signed in, and a server that closes releases its app (`releaseFougere`).

A source that does not open refuses the boot (`source-unopened`), naming its entry. A Nuxt app used to start with no rows and say so on its console alone.
