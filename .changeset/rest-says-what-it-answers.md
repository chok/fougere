---
'@fougere/adapter-rest': patch
'@fougere/compiler': minor
---

OpenAPI publishes the answer of an operation no entity describes, a text or a number at `200`, where it said `204`. REST answers `204` for a method that answers nothing (`void`), where it sent `200` and `null`; a method answering `null` still sends it. An input may be an `interface`, what it extends and its type parameters included; a type that holds itself is not checked, and the scan says so.
