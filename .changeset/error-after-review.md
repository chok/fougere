---
'@fougere/error': patch
'@fougere/core': patch
'@fougere/log': patch
'@fougere/adapter-rest': patch
'@fougere/calls': patch
'@fougere/cli': patch
'@fougere/observability': patch
---

- Breaking: `id` of an error is `trackingId`, on the wire too: what wraps an error keeps it, so it names no error. Redeploy the processes together. A class that extends `FougereError` overrides `newTrackingId` and `forwardedTrackingId`.
- One failure has one `trackingId`, however many times its error is read: the log and the caller could name two.
- An error that does not extend `PublicError` stays private in the process that receives it, whatever `kind` it states.
- Anything thrown makes an error, an object that cannot be a text included, and an id always has eight characters.
- It stays private in the app that called too, when the operation declares a public error of the same code.
- `ErrorDescriptor` is a JSON Schema too, and OpenAPI publishes it: `kind`, `address` and `operation` were answered and not described.
