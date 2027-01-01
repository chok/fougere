---
'@fougere/core': patch
'@fougere/compiler': patch
'@fougere/cli': patch
'@fougere/testing': patch
'@fougere/observability': patch
'@fougere/calls': patch
'@fougere/app': patch
'@fougere/admin': patch
'@fougere/adapter-file': patch
'@fougere/adapter-graphql': patch
'@fougere/adapter-rest': patch
'@fougere/adapter-sql': patch
'@fougere/state-session': patch
---

- Breaking: `of` is gone from the classes of these packages, each saying what it does: `new Topology(config)`, `Key.join('Repository', 'Post')`, `EffectiveOperationModel.fromDescriptors(fronds)`, `Splittability.fromApp(app)`, `Tables.fromView(view)`, `RouteTable.for(app)`, `PackageManager.fromAgent(agent)`. A handler answers `Page.from(rows)`, where it was `Page.of(rows)`.
