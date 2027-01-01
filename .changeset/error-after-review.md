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
- A private error of another process stays private in the app that called, when the operation declares a public error of the same code.
