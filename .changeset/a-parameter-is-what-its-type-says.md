---
'@fougere/core': minor
'@fougere/compiler': minor
'@fougere/adapter-rest': minor
---

Every parameter is judged by its type. `string` let an object through, `null` too; a call from another frond was not checked at all for a plain `number` or `boolean`; `sort: 'date' | 'title'` took any word, and `tags: string[]` a single text. All the refusals of a call come together. A binding written by hand states `shape: { type: 'number' }` in place of `coerce: 'number'`, and a choice of words is `oneOf('date', 'title')`. OpenAPI publishes the rules of a parameter, and a key repeated in a query is a list.
