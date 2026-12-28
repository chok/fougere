---
'@fougere/registry': minor
'@fougere/core': minor
'@fougere/defaults': minor
'@fougere/app': minor
'@fougere/nuxt': patch
'@fougere/cli': minor
---

The words of a project are put in place together when its app starts, in place of those it had.

- `fougere dev` forgets a word whose file was removed; it kept it until the next start.
- A transport or a source type of the project goes in `vocabulary/` as a `term()`, where it is read again safely.
- Breaking: `Registry.reloading` and the type `Replaced` are gone. `InstalledTerms.install(terms)` puts words in place, `InstalledTerms.installFor(terms, run)` undoes it when `run` fails.
- Breaking: `Term.is` and `term.register()` are gone.
- The refusal of an unknown name no longer looks for a second copy of Fougere in the process.
- `Registry.every` is gone: `@fougere/core` lists its registries. `registry.remove(name)` forgets a value.
- Breaking: `register()` returns nothing. A `vocabulary/` file exporting what `register()` returns is refused, `term-empty`: write `term()`.
- Breaking: `registry.all` is gone, `registry.entries` holds the names and the values.
- Breaking: `resolve(name)` takes no path. `new ConfigEntry(path).named(registry, name)`, of `@fougere/core`, names the line of the config.
- Breaking: `replace(name, value)` is `register(name, value, { replace: true })`. A `term()` takes it too, so a project may replace a word of Fougere, which comes back once the term is gone.
