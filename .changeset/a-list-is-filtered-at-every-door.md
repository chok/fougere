---
'@fougere/core': patch
'@fougere/adapter-graphql': patch
'@fougere/adapter-rest': patch
---

A list over GraphQL takes its filters as arguments, one value per field of its rows, and how it is paged and sorted in `pagination` — `posts(status: published, pagination: { limit: 10 })` — as REST reads `?status=published&limit=10`. `posts(limit: 10)` is now `posts(pagination: { limit: 10 })`. The OpenAPI document lists both: the options of a list (`limit`, `orderBy`…) and the fields it filters by. The fields are core's `criteriaOf`.
