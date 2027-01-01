import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import type { Conventions } from '@fougere/core';

/** The first files of a frond: an entity, and the handler that serves its rows. */
export class FrondSource {
  constructor(
    private readonly root: string,
    private readonly name: string,
    private readonly conventions: Conventions,
  ) {}

  exists(): boolean {
    return existsSync(this.directory());
  }

  /** The frond that serves an entity of this name already: two at one address would stop the app. */
  servedBy(entity: string): string | undefined {
    const { fronds, dirs } = this.conventions;
    const directory = join(this.root, fronds);
    if (!existsSync(directory)) return undefined;

    return readdirSync(directory).find((frond) =>
      existsSync(join(directory, frond, dirs.handlers, `${entity}Handler.ts`)),
    );
  }

  /** Writes them, and answers where, from the root of the project. */
  write(entity: string): string[] {
    const { entities, handlers } = this.conventions.dirs;
    const files: [string, string][] = [
      [
        join(this.directory(), entities, `${entity}.ts`),
        [
          "import { created, entity, primary, text } from '@fougere/schema';",
          '',
          `export default class ${entity} extends entity({`,
          '  id: primary(),',
          '  name: text({ min: 1, max: 200 }),',
          '  createdAt: created(),',
          '}) {}',
        ].join('\n'),
      ],
      [
        join(this.directory(), handlers, `${entity}Handler.ts`),
        [
          "import { Crud } from '@fougere/core';",
          `import type ${entity} from '../${entities}/${entity}.js';`,
          '',
          `export default class ${entity}Handler extends Crud<${entity}> {}`,
        ].join('\n'),
      ],
    ];
    for (const [path, text] of files) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, `${text}\n`);
    }

    return files.map(([path]) => relative(this.root, path));
  }

  private directory(): string {
    return join(this.root, this.conventions.fronds, this.name);
  }
}
