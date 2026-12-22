---
'@fougere/error': minor
'@fougere/schema': minor
'@fougere/registry': minor
'@fougere/container': minor
'@fougere/core': minor
'@fougere/compiler': minor
'@fougere/defaults': minor
'@fougere/log': minor
'@fougere/observability': patch
'@fougere/adapter-rest': patch
'@fougere/adapter-graphql': patch
'@fougere/cli': patch
---

What goes wrong is read the same way in the log, in the terminal and at the start of an app.

- A file of a frond that does not load stops the boot naming the file and the line; it printed the message alone.
- `log()` writes a refusal as one `info` line with no stack. An outage a caller may read, a `ServiceUnavailableError`, now leaves a line in the log, and an internal error is written once where REST wrote it twice.
- A boot says its warnings through one path, each once and under a code: `[port-unbound]` where it read `[ports]`.
- What the scan finds blocking stops the boot, as its page says: a directory it cannot read, a computed field that does not take a page. It was logged as an error and the app served less.
- A value that does not hold is refused in plainer words: `Unknown key. It takes "type", "path".`, `Expected number, got string.`, `"url" is missing.` A test or a page that compares those sentences changes with them.
- `SchemaError`, `RegistryError` and `ContainerError` extend `FougereError`.
