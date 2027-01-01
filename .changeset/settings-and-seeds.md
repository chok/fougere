---
'@fougere/adapter-graphql': patch
'@fougere/adapter-rest': patch
'@fougere/nuxt': patch
'@fougere/app': patch
'@fougere/cli': patch
'@fougere/compiler': patch
'@fougere/core': patch
'@fougere/defaults': patch
'@fougere/observability': patch
'@fougere/transport-http': patch
---

- Breaking: `new FrondSettings(config.fronds)` has `all`, `modules` and `loaded(fronds, only)`, in place of `keyedFrondEntries`, `namedModules` and `loadedFronds`, and `new FrondKey(key).isModule()` replaces `statesModule`. `Seeds.in(fronds)` has `entries`, `cycles` and `plant(app)`, in place of `orderSeeds` and `runSeeds`.
- Breaking: what one process holds is a property: `LogThreshold.level`, `BodyLimit.bytes` and `ProjectFile.loader`, in place of `logLevel`, `setLogLevel`, `maxBodyBytes`, `setMaxBodyBytes`, `getModuleLoader` and `setModuleLoader`. `new ConfigModules(entries).fronds()` replaces `configModules`, `FacadeModule.fromScan(scan, options).text` replaces `emitFacade`, and `new NamesModule(scan).text` replaces `emitNames`.
