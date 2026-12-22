# @fougere/registry

## 0.32.2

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
