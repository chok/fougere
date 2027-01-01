import ts from '@typescript/typescript6';
import { statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

interface TypeProject {
  options: ts.CompilerOptions;
  /** The files it was built to cover. */
  roots: Set<string>;
  program?: ts.Program;
}

/** The TypeScript programs of one scan: one per `tsconfig.json`, and one for the files no config reads. */
export class TypePrograms {
  /** How a project that wrote no `tsconfig.json` is read. */
  private static readonly WITHOUT_CONFIG: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.Node16,
    moduleResolution: ts.ModuleResolutionKind.Node16,
    strict: true,
    skipLibCheck: true,
  };

  /** The files parsed by an earlier scan of this process, taken again until they change. */
  private static readonly sourceFiles = new Map<
    string,
    { mtime: number; file: ts.SourceFile }
  >();

  /** The last program of each project, which the next one is built from. */
  private static readonly previous = new Map<
    string,
    { host: ts.CompilerHost; program?: ts.Program }
  >();

  private readonly projects = new Map<string, TypeProject>();

  constructor(private readonly root: string) {}

  /** Declares every file a scan will read, so each program is built once. */
  cover(filePaths: readonly string[]): void {
    for (const filePath of filePaths.map((path) => resolve(path))) {
      const project = this.projectOf(filePath);
      if (!project.roots.has(filePath)) project.program = undefined;
      project.roots.add(filePath);
    }
  }

  /** The program a file belongs to. */
  for(filePath: string): ts.Program {
    this.cover([filePath]);
    const key = this.configOf(filePath) ?? this.root;
    const project = this.projects.get(key)!;

    return (project.program ??= this.createProgram(key, project));
  }

  private projectOf(filePath: string): TypeProject {
    const config = this.configOf(filePath);
    const key = config ?? this.root;
    const known = this.projects.get(key) ?? {
      options: {
        ...(config ? this.optionsIn(config) : TypePrograms.WITHOUT_CONFIG),
        allowJs: true,
        noEmit: true,
      },
      roots: new Set<string>(),
    };
    this.projects.set(key, known);

    return known;
  }

  private configOf(filePath: string): string | undefined {
    return ts.findConfigFile(dirname(resolve(filePath)), ts.sys.fileExists);
  }

  private optionsIn(config: string): ts.CompilerOptions {
    const read = ts.readConfigFile(config, ts.sys.readFile);
    if (read.error)
      throw new Error(ts.flattenDiagnosticMessageText(read.error.messageText, '\n'));

    return ts.parseJsonConfigFileContent(read.config, ts.sys, dirname(config)).options;
  }

  private createProgram(key: string, { roots, options }: TypeProject): ts.Program {
    const previous = TypePrograms.previous.get(key);
    const host = previous?.host ?? this.hostOf(options);
    const program = ts.createProgram({
      rootNames: [...roots],
      options,
      host,
      oldProgram: previous?.program,
    });
    TypePrograms.previous.set(key, { host, program });

    return program;
  }

  private hostOf(options: ts.CompilerOptions): ts.CompilerHost {
    const host = ts.createCompilerHost(options);

    return {
      ...host,
      getSourceFile(fileName, ...asked) {
        const path = resolve(fileName);
        const mtime = statSync(path, { throwIfNoEntry: false })?.mtimeMs;
        const known = TypePrograms.sourceFiles.get(path);
        if (known && known.mtime === mtime) return known.file;
        const file = host.getSourceFile(fileName, ...asked);
        if (file && mtime !== undefined)
          TypePrograms.sourceFiles.set(path, { mtime, file });

        return file;
      },
    };
  }
}
