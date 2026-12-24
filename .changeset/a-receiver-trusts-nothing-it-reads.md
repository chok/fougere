---
'@fougere/transport-http': patch
'@fougere/core': patch
'@fougere/app': patch
'@fougere/react': patch
'@fougere/svelte': patch
'@fougere/admin': patch
'@fougere/cli': patch
---

**Two faults of a process that others call. Update if one of yours is reachable from another machine.**

- **A caller that left in the middle of its request stopped the process.** So did an operation whose answer cannot be written as JSON, a `BigInt` for one: it is now an `INTERNAL_ERROR`.
- **`verify` alone let unsigned calls through**, with the `state` they claimed. It now refuses them, and `requireIdentity` is gone: a receiver that verifies takes signed calls only. `fougere serve` was not concerned.

And smaller ones:

- `serve()` no longer takes a browser for a process when nothing stands `beside` its calls.
- A member of a call that is not what it should be, `state: 'root'`, is refused by name.
- An answer that comes too late, or stops halfway, is `GATEWAY_TIMEOUT` or `SERVICE_UNAVAILABLE`, where it was "non-JSON". An error no Fougere app writes keeps its message.
- Under Bun, a call that could not leave is tried again.
- `new PageDoor(…)` and `new PeerDoor(…)` are what `pageDoor(…)` and `peerDoor(…)` were, and `CALL_PATH` what `CALL_ENDPOINT` was.
