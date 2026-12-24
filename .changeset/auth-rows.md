---
'@fougere/auth-better': minor
'@fougere/app': minor
'@fougere/nuxt': minor
'@fougere/adapter-sql': minor
'@fougere/core': minor
---

Signing in through Google, GitHub or any OpenID Connect provider works: it always came back on an error page. So does the list of one's sessions.

One address is one account. `AuthUser.email` and the token of a session are unique, so `fougere migrate` creates an index, and names the rows to settle first when two share an address. A user of your own without `email: unique(text())` refuses the start (`auth-email-not-unique`), as does an entity called `Account`, `Session` or `Verification` that is not the auth's (`auth-entity-name-taken`).

A sign-up that breaks halfway leaves nothing behind. Whoever visits stays signed in: the cookie is extended with the session. Sessions that cannot be read answer `SERVICE_UNAVAILABLE`, where the visitor used to be nobody. Under Express, the app reads the cookie itself when no middleware said who calls.

A field of a frozen version may become `unique()`: the step used to be refused for good.
