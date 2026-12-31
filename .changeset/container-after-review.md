---
'@fougere/container': patch
'@fougere/core': patch
---

- A scope made by hand, `new Container(parent)`, is closed by its parent.
- One registration built by two scopes at once is no longer taken for a cycle.
- A boot that fails leaves the vocabulary of one that started since.
- A container builds no singleton while it closes: it would never be closed.
