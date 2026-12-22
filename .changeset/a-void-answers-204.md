---
'@fougere/adapter-rest': patch
---

A method answering `Promise<void>` answers `204` on REST, and OpenAPI says so. In a handler named after an entity it answered `200` with `null`.
