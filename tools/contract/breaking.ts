/** Loaded with `--import`: replaces the code of one built file as it loads, so nothing is written on disk. */
import { registerHooks } from 'node:module';
import { breaks } from './breaks.ts';

const broken = breaks.find((one) => one.name === process.env.FOUGERE_CONTRACT_BREAK);

registerHooks({
  load(url, context, next) {
    const loaded = next(url, context);
    if (!broken || !url.endsWith(broken.file)) return loaded;

    const source = String(loaded.source);
    if (!source.includes(broken.from))
      throw new Error(`${broken.file} no longer holds ${broken.from}`);

    return { ...loaded, source: source.replaceAll(broken.from, broken.to) };
  },
});
