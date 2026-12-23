---
'@fougere/adapter-rest': minor
'@fougere/schema': minor
'@fougere/core': patch
---

- **Two operations at one REST address refuse the boot**, naming both and the line that gives one its own: `operations: { 'post.findById': { rest: { path: '/…' } } }`. The first used to answer for both, in silence: `list(tag)` and `findById(id)` are both `/posts/:x`.
- **A list is sent in the query**, `/posts/find-many?ids=a&ids=b`, where its address held one value only, `/posts/find-many/a`.
- `?tags=a` is a list of one, and `?rank=3` a number where the field may be `null`; both were refused.
- An address that cannot be decoded, `/posts/%E0%A4%A`, is a `400` where it was a `500`.
- `HEAD` answers what `GET` does, without the body.
- `prefix: 'v1'` and `'/v1/'` are `/v1` everywhere, `openapi.json` included.
- The OpenAPI document says `200` and the row for a removal that answers it, and puts a parameter in the query when that is where it is read.
- `Shapes.fromQuery(shape, value)` reads what a query string holds, a list included.
- The document says `201` wherever the door answers it: both read one rule.
- `new RouteTable(…).match(method, path)` is what `matchRoute(table, method, segmentsOf(path))` was, and `new PublishedApi(app)` what `describedAt` and `describedPaths` were: `at(method, path)` and `paths`.
