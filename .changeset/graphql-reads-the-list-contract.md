---
'@fougere/core': patch
'@fougere/adapter-graphql': patch
---

A list over GraphQL answers what the same list over REST answers: `limit`, `offset`, `page`, `after`, `orderBy` and `order` reach the operation, where `posts(limit: 1)` answered every row, and a bad option is refused the same way. `total` is counted when `count: true` asks for it, as `?count=true` does, in the same call. The option names and shapes are core's `LIST_OPTION_SHAPES`.
