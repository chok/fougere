---
'@fougere/core': minor
'@fougere/adapter-rest': patch
'@fougere/adapter-graphql': patch
'@fougere/app': patch
'@fougere/cli': patch
'@fougere/testing': patch
'@fougere/transport-http': patch
---

What `@fougere/core` hands to a package that extends it is a class where it was a function. Nothing an app writes has moved.

| before | now |
|---|---|
| `resolveEffectiveOperations(fronds, options)` | `EffectiveOperationModel.of(fronds, options)` |
| `verify(app)` | `Splittability.of(app).violations()` |
| `nested(fronds, entries)` | `FrondTree.nested(fronds, entries)` |
| `identityCardOf(app, surface, reader)` | `AppCard.write(app, surface, reader)` |
| `assertIdentityCard(value, source)` | `IdentityCardReader.read(value, source)` |
| `signEnvelope(identity, call)`, `verifyEnvelope(token, root, call)` | `CallEnvelope.sign(identity, call)`, `CallEnvelope.verify(token, root, call)` |
| `readWithin(body, max, declared)`, `bodyTextOf(request, max)` | `new BodyReader(max).text(body, declared)`, `.textOf(request)` |
| `jsonBodyOf(request)` | `new BodyReader(maxBodyBytes()).jsonOf(request)` |
| `formatted(record, color)`, `envLevel()` | `new LineFormat(color).format(record)`, `LogThreshold.stated()` |

Between two processes, `rpc.refuses` answers `leaving` where it answered `marked`, and `rpc.forget` takes `targets`: deploy every process of an app together. `hasForeignKey` and `markOf` are no longer exported.
