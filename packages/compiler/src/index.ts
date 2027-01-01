/** The scan: reading a project's source to produce the descriptors core boots from. Each door loads TypeScript when it is called. */
import type {
  Conventions,
  ConventionsInput,
  CreateAppOptions,
  Diagnostic,
  ScanResult,
} from '@fougere/core';
import type { FrondDescriptor, HandlerEntry } from '@fougere/core/descriptor';
import { ProjectFile } from '@fougere/core/node';
import type { Compiled } from './build/ProjectBuild.js';
import type { CrossFrondImport, TestReachingCode } from './check/FrondImports.js';
import type { HandlerDeclaration } from './check/HandlerFile.js';
import type { OutsideConvention } from './check/FrondDirectory.js';
import { Statement } from './statement/Statement.js';

export type { Compiled } from './build/ProjectBuild.js';

type FrondLocation = Pick<FrondDescriptor, 'name' | 'source'>;

/** Reads the fronds of a project from its sources, `filter` naming those to keep. */
export async function scanProject(
  root: string,
  filter?: readonly string[],
  conventions?: ConventionsInput,
): Promise<ScanResult> {
  const { Scan } = await import('./scan/Scan.js');

  return new Scan(root, conventions).read(filter);
}

/** The scan as the `fronds.ts` an author would write: one `frond()` call per frond. */
export function emitAppOptions(
  scan: ScanResult,
  { outFile }: { outFile?: string } = {},
): string {
  return new Statement(scan, outFile).render();
}

/** Writes `.fougere/fronds.generated.ts` from the scan, for a project that wrote no `fronds.ts`. */
export async function writeAppOptions(
  root: string,
  conventions?: ConventionsInput,
): Promise<{ file: string; diagnostics: Diagnostic[] }> {
  const { GeneratedFiles } = await import('./statement/GeneratedFiles.js');
  const files = await GeneratedFiles.scan(root, conventions);
  await files.writeFronds();

  return { file: files.fronds, diagnostics: files.scan.diagnostics };
}

/** The fronds and the vocabulary the scan writes, read back — narrowed to `only`, the way a host reads it. */
export async function scannedAppOptions(
  root: string,
  {
    only,
    conventions,
  }: { only?: readonly string[]; conventions?: ConventionsInput } = {},
): Promise<Required<Pick<CreateAppOptions, 'fronds' | 'vocabulary'>>> {
  return new ProjectFile((await writeAppOptions(root, conventions)).file).appOptions(
    only,
  );
}

/** What a host writes when it starts: the fronds, the facade and the names, from one scan. */
export async function writeDerived(root: string): Promise<void> {
  const { GeneratedFiles } = await import('./statement/GeneratedFiles.js');
  await GeneratedFiles.writeAll(root);
}

/** Transpiles the files the config and the statement reach into `out`, at the paths they had under `root`. */
export async function compileProject(
  root: string,
  scan: ScanResult,
  out: string,
): Promise<Compiled> {
  const { ProjectBuild } = await import('./build/ProjectBuild.js');

  return (await ProjectBuild.load(root, scan, out)).write();
}

/** The adapter names this project depends on — empty when it has no package.json to read. */
export async function adaptersOf(root: string): Promise<string[]> {
  const { InstalledAdapters } = await import('./check/InstalledAdapters.js');

  return new InstalledAdapters(root).names();
}

/** Every relative import that resolves outside its own frond. */
export async function crossFrondImports(
  fronds: readonly FrondLocation[],
): Promise<CrossFrondImport[]> {
  const { FrondImports } = await import('./check/FrondImports.js');

  return new FrondImports(fronds).crossing();
}

/** Every import a test outside the fronds makes into a frond's code rather than its declarations. */
export async function testsReachingCode(
  root: string,
  fronds: readonly FrondLocation[],
  conventions: Conventions,
): Promise<TestReachingCode[]> {
  const { FrondImports } = await import('./check/FrondImports.js');

  return new FrondImports(fronds).fromTests(root, conventions);
}

/** What a handler file declares besides its handler: a rule belongs in `rules/`, a service in `services/`. */
export async function handlerDeclarations(
  fronds: readonly {
    name: string;
    handlers: readonly Pick<HandlerEntry, 'name' | 'filePath'>[];
  }[],
  conventions: Conventions,
): Promise<HandlerDeclaration[]> {
  const { HandlerFile } = await import('./check/HandlerFile.js');
  const files = fronds.flatMap(({ name, handlers }) =>
    handlers.map((handler) => new HandlerFile(name, handler)),
  );

  return (await Promise.all(files.map((file) => file.besides(conventions)))).flat();
}

/** What sits in a frond outside its convention directories. */
export async function outsideConventions(
  fronds: readonly FrondLocation[],
  conventions: Conventions,
): Promise<OutsideConvention[]> {
  const { FrondDirectory } = await import('./check/FrondDirectory.js');

  return (
    await Promise.all(
      fronds.map((frond) => new FrondDirectory(frond, conventions).outsideConventions()),
    )
  ).flat();
}
