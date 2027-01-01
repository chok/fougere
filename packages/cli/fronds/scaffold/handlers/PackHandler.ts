import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { Conventions } from '@fougere/core';
import { Project } from '@fougere/core/node';

export default class PackHandler {
  private static readonly OPTIONS = {
    target: 'ES2022',
    module: 'Node16',
    moduleResolution: 'Node16',
    declaration: true,
    outDir: './dist',
    rootDir: '.',
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
  };

  /** Compile a frond's entities into a package. */
  async execute(input: { frond: string }): Promise<{ path: string; entities: string[] }> {
    const project = Project.around(process.cwd());
    const conventions = await project.conventions();
    const directory = join(project.root, conventions.fronds, input.frond);
    if (!existsSync(directory))
      throw new Error(`Frond '${input.frond}' not found at ${directory}`);

    const entities = this.entitiesIn(join(directory, conventions.dirs.entities));
    this.writeIndex(directory, conventions, entities);
    this.compile(directory, conventions.dirs.entities);
    this.writeManifest(
      directory,
      conventions.packageOf(input.frond),
      conventions.dirs.entities,
    );

    return { path: join(directory, 'dist'), entities };
  }

  private entitiesIn(directory: string): string[] {
    const files = existsSync(directory)
      ? readdirSync(directory).filter(
          (file) => file.endsWith('.ts') && !file.endsWith('.d.ts'),
        )
      : [];
    if (files.length === 0) throw new Error(`No entity in ${directory}`);

    return files.map((file) => basename(file, '.ts')).sort();
  }

  /** The file a consumer imports, refused where a person wrote one. */
  private writeIndex(
    directory: string,
    { dirs, fronds }: Conventions,
    entities: readonly string[],
  ): void {
    const path = join(directory, 'index.ts');
    const written = existsSync(path)
      ? readFileSync(path, 'utf8').split('\n').filter(Boolean)
      : [];
    if (
      !written.every((line) =>
        /^export \{ default as \w+ \} from '\.\/[^']+';$/.test(line),
      )
    ) {
      throw new Error(
        `${fronds}/${basename(directory)}/index.ts is yours, and this command writes its own there. Move it to rules/ or services/.`,
      );
    }

    writeFileSync(
      path,
      entities
        .map(
          (name) =>
            `export { default as ${name} } from './${dirs.entities}/${name}.js';\n`,
        )
        .join(''),
    );
  }

  private compile(directory: string, entities: string): void {
    const path = join(directory, 'tsconfig.build.json');
    writeFileSync(
      path,
      JSON.stringify(
        {
          compilerOptions: PackHandler.OPTIONS,
          include: ['index.ts', `${entities}/**/*.ts`],
        },
        null,
        2,
      ),
    );
    try {
      execFileSync('npx', ['tsc', '-p', path], { cwd: directory, stdio: 'inherit' });
    } finally {
      rmSync(path);
    }
  }

  private writeManifest(directory: string, name: string, entities: string): void {
    const path = join(directory, 'package.json');
    const manifest = existsSync(path)
      ? (JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>)
      : { name, version: '0.0.1', type: 'module' };
    const peerDependencies = {
      '@fougere/schema': '*',
      ...(manifest.peerDependencies as Record<string, string> | undefined),
    };

    writeFileSync(
      path,
      `${JSON.stringify(
        {
          ...manifest,
          exports: {
            '.': { types: './dist/index.d.ts', default: './dist/index.js' },
            [`./${entities}/*`]: {
              types: `./dist/${entities}/*.d.ts`,
              default: `./dist/${entities}/*.js`,
            },
            './package.json': './package.json',
          },
          files: ['dist', 'package.json'],
          peerDependencies,
        },
        null,
        2,
      )}\n`,
    );
  }
}
