---
'@fougere/schema': minor
'@fougere/core': minor
'@fougere/adapter-graphql': patch
---

A `fronds.ts` written by hand states a signature with the types themselves: `params: { id: Primary(Post), input: Create(Post), state: State }`, `output: Page(Post)`, `output: { type: Post, optional: true }`. `State` replaces the string `'State'`. `Markers` (`@fougere/core`) holds what each of these types means. In a binding plan, `{ kind: 'context' }` and `{ kind: 'state' }` are now `{ kind: 'value', type: 'InvocationContext' }` and `{ kind: 'value', type: 'State' }`. GraphQL reads how much an operation answers off its contract, so a page or a list stated by hand is one.
