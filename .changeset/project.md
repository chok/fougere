---
'@fougere/core': patch
'@fougere/compiler': patch
'@fougere/defaults': patch
'@fougere/app': patch
'@fougere/nuxt': patch
'@fougere/next': patch
'@fougere/vite': patch
'@fougere/oclif': patch
'@fougere/cli': patch
'@fougere/testing': patch
---

- Breaking: a project is an object, `Project` of `@fougere/core/node`, in place of the functions that took its directory. `Project.around(dir)` replaces `projectRootOf`, `new Project(root)` has `config()`, `conventions()`, `aliases()`, `apps`, `appAt(dir)` and `name`, and `ConfigFile.near(dir)` is the config an app reads. `Conventions` is a class: `new Conventions(config.conventions)` replaces `resolveConventions`.
