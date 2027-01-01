import { BootError } from './BootError.js';
import type { CreateAppOptions } from './boot/CreateAppOptions.js';
import type { FrondDescriptor } from './descriptor/FrondDescriptor.js';
import { pathToFileURL } from 'node:url';
import type { ModuleLoader } from './loader.js';

/** A source file of the project, imported by the loader in force — or the boot stopped, naming the line that failed. */
export class ProjectFile {
  /** What imports every file of the project; a host that compiles puts its own. Ex: `ProjectFile.loader = (path) => jiti.import(path)`. */
  static loader: ModuleLoader = async (path, options) => {
    const url = pathToFileURL(path).href;

    return await import(options?.fresh ? `${url}?v=${Date.now()}` : url);
  };

  constructor(private readonly path: string) {}

  async load(options?: { fresh?: boolean }): Promise<Record<string, unknown>> {
    try {
      return await ProjectFile.loader(this.path, options);
    } catch (cause) {
      if (cause instanceof BootError) throw cause;
      const message = cause instanceof Error ? cause.message : String(cause);

      throw new BootError({
        code: 'file-not-loaded',
        message,
        filePath: this.failedAt(cause),
        cause,
      });
    }
  }

  /** What a `fronds.ts` holds, whoever wrote it: its fronds, those of `only` when it is given, and its vocabulary. */
  async appOptions(
    only?: readonly string[],
  ): Promise<Required<Pick<CreateAppOptions, 'fronds' | 'vocabulary'>>> {
    const exported = await this.load();
    const fronds = exported.default as FrondDescriptor[];

    return {
      fronds: only ? fronds.filter((frond) => only.includes(frond.name)) : fronds,
      vocabulary: (exported.vocabulary ?? []) as NonNullable<
        CreateAppOptions['vocabulary']
      >,
    };
  }

  /** The first line of the project its stack goes through, which is another file when this one imports it. */
  private failedAt(cause: unknown): string {
    const frames = (cause as { stack?: string } | undefined)?.stack?.split('\n') ?? [];
    const own = frames.find(
      (frame) =>
        /^\s+at .*\.tsx?:\d+:\d+\)?$/.test(frame) && !frame.includes('/node_modules/'),
    );

    return own?.match(/((?:\/|[A-Z]:)[^()]*\.tsx?:\d+):\d+/)?.[1] ?? this.path;
  }
}
