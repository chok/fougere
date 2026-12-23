import { entity, bool, optional, text } from '@fougere/schema';

export default class LoadTest extends entity({
  root: optional(text({ description: 'Project to read. Default: the one around the current directory' })),
  facade: optional(text({ description: 'Where the calls go. Default: http://127.0.0.1:3000/_fougere/call' })),
  out: optional(text({ description: 'Where to write it, or empty to print it. Default: load.js in the project' })),
  force: bool({ default: false, description: 'Replace an existing file, and the weights, stages and thresholds edited in it' }),
  json: bool({ default: false, description: 'Print the scenario as JSON, with nothing else on stdout' }),
}) {}
