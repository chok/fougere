/** Files — one per instance, a directory per entity, in JSON or YAML. */
import { Sources, type Source } from '@fougere/core';
import { Format, type Accepted } from '@fougere/schema';
import { FileFormat } from './FileFormat.js';
import { FileSource, type FileSourceOptions } from './FileSource.js';

export type { FileSourceOptions };

/** Rows in files, for an app that states its source in code rather than under `sources:`. */
export function createFileSource(options: FileSourceOptions): Source {
  return new FileSource(options);
}

const FILE = Format.object('source/file')
  .key('type', Format.tokens(['file']))
  .key('path', Format.text)
  .key('format', Format.tokens(FileFormat.NAMES))
  .needs('type', 'path')
  .closed();

declare module '@fougere/core' {
  interface FougereSources {
    file: Accepted<typeof FILE>;
  }
}

Sources.register('file', {
  format: FILE,
  open: ({ path, format }) => new FileSource({ path, format }),
});
