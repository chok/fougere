---
'@fougere/auth-better': minor
'@fougere/app': minor
'@fougere/nuxt': minor
'@fougere/adapter-sql': minor
'@fougere/core': minor
---

Signing in through Google, GitHub or any OpenID Connect provider works: it always came back on an error page. So does the list of one's sessions. better-auth is 1.7: a provider under `oidc` is started at `/auth/sign-in/social` and comes back on `/auth/callback/<name>`, so its address changes where it is registered.

A forgotten password can be reset: extend `AuthMailer`, which says what to send, and hand the class to `betterAuth({ mailer })`.

An empty `secret` stops the start (`auth-secret-missing`). A field of the user marked `readOnly` travels with whoever is signed in: every call of theirs was refused.

One address is one account. `AuthUser.email` and the token of a session are unique, so `fougere migrate` creates an index, and names the rows to settle first when two share an address.

A sign-up that breaks halfway leaves nothing behind. Whoever visits stays signed in: the cookie is extended with the session. Sessions that cannot be read answer `SERVICE_UNAVAILABLE`, where the visitor used to be nobody. Under Express, the app reads the cookie itself when no middleware said who calls.

A field of a frozen version may become `unique()`: the step used to be refused for good.
