# @fougere/registry

## 0.41.0

### Patch Changes

- @fougere/error@0.41.0

## 0.40.0

### Patch Changes

- @fougere/error@0.40.0

## 0.39.0

### Patch Changes

- @fougere/error@0.39.0

## 0.38.0

### Patch Changes

- @fougere/error@0.38.0

## 0.37.0

### Patch Changes

- @fougere/error@0.37.0

## 0.36.0

### Patch Changes

- @fougere/error@0.36.0

## 0.35.2

### Patch Changes

- @fougere/error@0.35.2

## 0.35.1

### Patch Changes

- @fougere/error@0.35.1

## 0.35.0

### Patch Changes

- @fougere/error@0.35.0

## 0.34.0

### Patch Changes

- @fougere/error@0.34.0

## 0.33.0

### Minor Changes

- 6375950: What goes wrong is read the same way in the log, in the terminal and at the start of an app.

  - A file of a frond that does not load stops the boot naming the file and the line; it printed the message alone.
  - `log()` writes a refusal as one `info` line with no stack. An outage a caller may read, a `ServiceUnavailableError`, now leaves a line in the log, and an internal error is written once where REST wrote it twice.
  - A boot says its warnings through one path, each once and under a code: `[port-unbound]` where it read `[ports]`.
  - What the scan finds blocking stops the boot, as its page says: a directory it cannot read, a computed field that does not take a page. It was logged as an error and the app served less.
  - A value that does not hold is refused in plainer words: `Unknown key. It takes "type", "path".`, `Expected number, got string.`, `"url" is missing.` A test or a page that compares those sentences changes with them.
  - `SchemaError`, `RegistryError` and `ContainerError` extend `FougereError`.

### Patch Changes

- Updated dependencies [d92cc64]
- Updated dependencies [833e4ca]
- Updated dependencies [6375950]
  - @fougere/error@0.33.0

## 0.32.1

## 0.32.0

### Minor Changes

- f22fcd4: A `vocabulary/` file exports its term, and the process lists it beside its fronds.

  `export const slug = StringFormats.term('slug', …)` — `Registry.term` on every registry, `Verbs.term`
  included — and `export const vocabulary = [slug]` in `fronds.ts`, which the scan writes and every
  host hands to `createApp({ vocabulary })`. An entity still names the word (`format: 'slug'`). A file
  that registered at module level was imported for that effect alone, and Nitro dropped it from
  `demos/nuxt-blog`'s server build: a 500 at the first write. A term an entity names and nothing in
  the process answers now refuses the boot (`term-missing`), over `NamedTerm.in(schema)`.

### Patch Changes

- 4496a1f: Refusals and warnings say what is wrong and the line to write, without explaining the mechanism:
  `ItemHandler asks for ItemStorage. Ask for the repository instead: constructor(private item: Repository<Item>) {}.`

## 0.31.0-alpha.1

## 0.31.0-alpha.0

## 0.30.0-alpha.7

## 0.30.0-alpha.6

## 0.30.0-alpha.5

## 0.30.0-alpha.4

## 0.30.0-alpha.3

## 0.30.0-alpha.2

## 0.30.0-alpha.1

## 0.30.0-alpha.0

## 0.29.0-alpha.3

## 0.29.0-alpha.2
