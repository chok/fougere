# split-playground

Four fronds of one app in a browser tab: three behind processes played by Web Workers, one in the
page itself. Each switch is a line of the config, and none touches the fronds' code.

```bash
pnpm -C demos/split-playground dev    # http://127.0.0.1:5190
pnpm -C demos/split-playground e2e    # every scenario, in Chromium
```

- **`processes:`** moves `pricing` or `catalog` into its own worker. The call keeps its answer and
  gains its messages, listed under the page.
- **A stopped process** answers `GATEWAY_TIMEOUT` when it stays silent, `SERVICE_UNAVAILABLE` (after
  one retry) when it refuses the connection.
- **`platform: [retryReads()]`** is an operator's rule: a read left unanswered is tried once more, a
  write never. It reads the operation's kind off its card.
- **`client://web`** reaches `preferences`, a frond running in the page with its rows in
  `localStorage`. Close the client channel and it comes back to the server, its rows shared by all.

Fougère runs unmodified in every worker. Only the network between them is played by the page: its
latency, a lost message, a process that stays silent or refuses.
