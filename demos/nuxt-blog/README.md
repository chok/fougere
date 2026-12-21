
## Production

Build from the workspace root (`pnpm -r build`) or with `pnpm exec nuxt build`: this demo declares its
own `pnpm-workspace.yaml` for `fronds/*`, and `pnpm build` from inside would resolve against that one.
[`site/Dockerfile`](../../site/Dockerfile) shows what a server needs beside `.output`.

`pnpm dev` and `pnpm dev:blog` are unaffected. Both read the schema and refuse a database
behind the entities: `pnpm migrate` first.
