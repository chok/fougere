import { execSync } from 'node:child_process';
import { existsSync, writeFileSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join, basename } from 'node:path';
import { resolveConventions, frondPackage } from '@fougere/core';
import { loadConfig, projectRootOf } from '@fougere/core/node';

export default class BuildFrondHandler {
  private root = projectRootOf(process.cwd());

  /** Build a frond into a standalone deployable package. */
  async execute(input: { frond: string }): Promise<{ path: string; entities: string[] }> {
    const conventions = resolveConventions((await loadConfig(this.root)).conventions);
    const frondDir = join(this.root, conventions.fronds, input.frond);

    if (!existsSync(frondDir)) {
      throw new Error(`Frond '${input.frond}' not found at ${frondDir}`);
    }

    const entitiesDir = join(frondDir, conventions.dirs.entities);
    if (!existsSync(entitiesDir)) {
      throw new Error(`No ${conventions.dirs.entities}/ directory in frond '${input.frond}'`);
    }

    const entityFiles = readdirSync(entitiesDir)
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'))
      .sort();

    if (entityFiles.length === 0) {
      throw new Error(`No .ts files in ${entitiesDir}`);
    }

    const entityNames = entityFiles.map((f) => basename(f, '.ts'));

    const indexLines = entityNames.map(
      (name) => `export { default as ${name} } from './${conventions.dirs.entities}/${name}.js';`,
    );
    const index = join(frondDir, 'index.ts');
    const reexports = /^export \{ default as \w+ \} from '\.\/[^']+';$/;
    if (existsSync(index) && !readFileSync(index, 'utf8').split('\n').filter(Boolean).every((line) => reexports.test(line))) {
      throw new Error(`fronds/${input.frond}/index.ts is yours, and this command writes its own there. Move it to rules/ or services/.`);
    }
    writeFileSync(index, indexLines.join('\n') + '\n');

    const tsconfig = {
      compilerOptions: {
        target: 'ES2022',
        module: 'Node16',
        moduleResolution: 'Node16',
        declaration: true,
        outDir: './dist',
        rootDir: '.',
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
      },
      include: ['index.ts', `${conventions.dirs.entities}/**/*.ts`],
    };

    const tsconfigPath = join(frondDir, 'tsconfig.build.json');
    writeFileSync(tsconfigPath, JSON.stringify(tsconfig, null, 2));

    try {
      execSync('npx tsc -p tsconfig.build.json', { cwd: frondDir, stdio: 'inherit' });
    } finally {
      try { unlinkSync(tsconfigPath); } catch { /* ignore */ }
    }

    const pkgPath = join(frondDir, 'package.json');
    const pkg = existsSync(pkgPath)
      ? JSON.parse(readFileSync(pkgPath, 'utf-8'))
      : { name: frondPackage(input.frond, conventions), version: '0.0.1', type: 'module' };

    pkg.exports = {
      '.': {
        types: './dist/index.d.ts',
        default: './dist/index.js',
      },
      [`./${conventions.dirs.entities}/*`]: {
        types: `./dist/${conventions.dirs.entities}/*.d.ts`,
        default: `./dist/${conventions.dirs.entities}/*.js`,
      },
      './package.json': './package.json',
    };

    pkg.files = ['dist', 'package.json'];

    pkg.peerDependencies ??= {};
    pkg.peerDependencies['@fougere/schema'] ??= '*';

    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

    return { path: join(frondDir, 'dist'), entities: entityNames };
  }
}
