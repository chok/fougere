---
'@fougere/observability': minor
---

**The figures it is read for were wrong, and it could hold up the app it watches.**

- **`selfMs` leaves out the operations an operation called**, and not its statements alone: one that only waits for others now reads almost none, and two calls made together are waited for once. `fougere.operation.self` drops on a dashboard you already have.
- **`sample` sends what it keeps.** Every trace left, whatever the share. The metrics still count every call.
- **A call between two processes tells its two ends apart**, `fougere.crossing` being `sent` or `received`: both counted it, so a total over processes was too high. Leave `sent` out of it.
- A release no longer waits for a collector that never answers, beyond 5 seconds, and an `onError` that throws no longer stops the process. A batch is not sent while the one before is on its way.
- Two apps of one process no longer receive each other's statements, and a frond an extension brought is no longer reported as running elsewhere.

`tracing()` answers a `Tracer` and `metrics()` a `Metrics`. A series of its snapshot is `{ dimensions, duration, self, statements }`.
