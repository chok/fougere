---
'@fougere/core': minor
'@fougere/compiler': minor
---

What a constructor asks for names its entities as classes: `deps: [['Repository', Post], ['Facade', 'PostHandler'], 'Clock']` in a `fronds.ts`. A generic service asked for a view, `Recent<PostCard>`, is handed the repository of `Post`, where it refused the boot. A text, `'Repository<Post>'`, still reads; a view needs its class.
