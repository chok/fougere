import { entity, text, number, optional } from '@fougere/schema';

/** `fougere dev [process]` — run the app, or a process of `processes:`, from its sources, booted again at every change. */
export default class Dev extends entity({
  process: optional(
    text({ min: 1, description: 'Process of processes: to run (default: the app)' }),
  ),
  port: optional(
    number({
      description:
        'Port to listen on (default the port of a local process url, else PORT, else 4100)',
    }),
  ),
  host: optional(
    text({
      min: 1,
      description:
        'Address to listen on (default 127.0.0.1; 0.0.0.0 in a container, with FOUGERE_ROOT_KEY)',
    }),
  ),
}) {}
