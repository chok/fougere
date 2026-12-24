---
'@fougere/observability': minor
'@fougere/core': minor
'@fougere/defaults': patch
'@fougere/app': patch
'@fougere/testing': patch
---

**`observability()` is the whole of it**: where it sends is the environment's, by the variables OpenTelemetry names.

```bash
OTEL_EXPORTER_OTLP_ENDPOINT=https://ingest.eu.signoz.cloud
OTEL_EXPORTER_OTLP_HEADERS=signoz-ingestion-key=…
```

- `service`, `otlp`, `onError` and `flushMs` are gone. A collector that asks for a key can be reached, which none could; each process is called by its own name, where every one was `fougere`; and a collector that is lost is told once, with what to check, then once when it is back.
- The order of `platform:` says nothing any more: with `log()` first, as the docs wrote it, the lines of a call lost their trace.
- A trace carries the message and the stack of what broke, and `fougere.self_ms`; a log line carries them too. The code of an error is `fougere.error.code` in a trace as in a metric.

**The figures it is read for were wrong, and it could hold up the app it watches.**

- **`selfMs` leaves out the operations an operation called**, and not its statements alone: one that only waits for others now reads almost none, and two calls made together are waited for once. `fougere.operation.self` drops on a dashboard you already have.
- **`sample` sends what it keeps.** Every trace left, whatever the share. The metrics still count every call.
- **A call between two processes tells its two ends apart**, `fougere.crossing` being `sent` or `received`: both counted it, so a total over processes was too high. Leave `sent` out of it.
- A release no longer waits for a collector that never answers, beyond 5 seconds, and a batch is not sent while the one before is on its way.
- Two apps of one process no longer receive each other's statements, and a frond an extension brought is no longer reported as running elsewhere.

`tracing`, `metrics`, `otlp`, `logs`, `currentSpan` and `registerFlush` are no longer exported. A package that measures finds `Tracer` under `@fougere/observability/tracing`.

`@fougere/core`: `app.within(context)` runs every call inside what an extension opens, whatever the order of the others, and `app.name` is what a process is called, given by its host (`createApp({ name })`).
