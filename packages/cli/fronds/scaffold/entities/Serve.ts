import { entity, text, number, optional } from "@fougere/schema";

/** `fougere serve [process]` — run the app, or a process of `processes:`, from what `fougere build` wrote. */
export default class Serve extends entity({
  process: optional(text({ min: 1, description: "Process of processes: to run (default: the app)" })),
  port: optional(number({ description: "Port to listen on (default the port of a local process url, else PORT, else 4100)" })),
}) {}
