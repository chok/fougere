---
'@fougere/core': minor
'@fougere/compiler': patch
---

Where a parameter gets its value is read once, off the type itself, where the boot used to write the type as text and recognize it again by its name. A contract written by hand as `{ signature }` with no `binding` is refused (`operation-unbound`): state `params` instead, `{ params: { user: User } }`. A computed field states its own the same way, `fieldMeta: [{ name: 'mine', params: { reader: Reader } }]`. A parameter that is a list of entities is refused at boot, where it was served without being judged.
