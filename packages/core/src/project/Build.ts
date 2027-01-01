import { join } from 'node:path';

/** What `fougere build` writes, and `fougere serve` starts from. */
export const BUILD = {
  directory: join('.fougere', 'build'),
  /** Alias → directory relative to the build. */
  aliases: 'aliases.json',
  /** The keys the config names by module → their import. */
  modules: 'modules.js',
} as const;
