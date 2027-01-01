import { extname } from 'node:path';
import type { Values } from '@fougere/core';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';

/** What a file of a source is written in, told by its extension. */
export class FileFormat {
  static readonly NAMES = ['json', 'yaml'] as const;

  private static readonly all: Readonly<Record<FileFormat['name'], FileFormat>> = {
    json: new FileFormat('json', ['.json'], JSON.parse, (values) =>
      JSON.stringify(values, null, 2),
    ),
    yaml: new FileFormat(
      'yaml',
      ['.yaml', '.yml'],
      (text) => parseYaml(text) as unknown,
      (values) => stringifyYaml(values),
    ),
  };

  private constructor(
    readonly name: (typeof FileFormat.NAMES)[number],
    readonly extensions: readonly string[],
    readonly parse: (text: string) => unknown,
    readonly write: (values: Values) => string,
  ) {}

  static named(name: FileFormat['name']): FileFormat {
    return FileFormat.all[name];
  }

  static for(file: string): FileFormat | undefined {
    return Object.values(FileFormat.all).find(({ extensions }) =>
      extensions.includes(extname(file)),
    );
  }

  /** Every extension a file may have. */
  static get extensions(): string[] {
    return Object.values(FileFormat.all).flatMap(({ extensions }) => extensions);
  }
}
