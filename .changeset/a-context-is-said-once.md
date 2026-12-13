---
'@fougere/core': minor
'@fougere/cli': minor
'@fougere/adapter-graphql': patch
---

`contexts` left an effective operation and `fougere explain --json`: a parameter already says it is given the `InvocationContext`. GraphQL builds its arguments from the binding alone, so `registerOperations` called by hand needs one — `contractOf` writes it.
