import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { ConfigEntry } from '../ConfigEntry.js';
import { isExtension } from '../descriptor/ExtensionEntry.js';
import type { FrondEntries } from '../config/FrondEntries.js';
import { FrondKey } from '../config/FrondKey.js';
import { FrondSettings, type NamedModule } from '../config/FrondSettings.js';
import type { ModuleLoader } from '../loader.js';
import { ProjectFile } from '../ProjectFile.js';

/** A module the config names, and the frond its export makes. */
class ConfigModule {
  private static readonly UNREACHABLE = new Set([
    'ERR_MODULE_NOT_FOUND',
    'ERR_PACKAGE_PATH_NOT_EXPORTED',
  ]);

  private readonly entry: ConfigEntry;

  constructor(
    private readonly module: NamedModule,
    private readonly loader: ModuleLoader,
  ) {
    this.entry = new ConfigEntry(`fronds.${module.path}`);
  }

  async frond(): Promise<FrondDescriptor> {
    const { key, value } = this.module;
    const made = this.factoryIn(await this.load())(value);
    if (isExtension(made)) this.refuseExtension();

    return new FrondKey(key).isPackage()
      ? { ...(made as FrondDescriptor), name: key }
      : (made as FrondDescriptor);
  }

  /** The export named after the file or the package: `mail` of `@acme/mail`. */
  private get exportName(): string {
    return this.module.key
      .split('/')
      .at(-1)!
      .replace(/\.[cm]?[jt]s$/, '');
  }

  private async load(): Promise<Record<string, unknown>> {
    const { key, path } = this.module;
    try {
      return await this.loader(key);
    } catch (cause) {
      if (!ConfigModule.UNREACHABLE.has((cause as { code?: string })?.code ?? ''))
        throw cause;
      const named = path === key ? `'${key}'` : `'${path}' extends '${key}'`;

      return this.entry.refuse(
        'module-not-found',
        `The entry ${named}, which this project cannot import. ` +
          'Install the package that provides it, or check the spelling.',
        cause,
      );
    }
  }

  private factoryIn(exported: Record<string, unknown>): (argument?: unknown) => unknown {
    const { exportName } = this;
    const factory = exported[exportName] ?? exported.default;
    if (typeof factory === 'function') return factory as (argument?: unknown) => unknown;

    return this.entry.refuse(
      'module-without-frond',
      `'${this.module.key}' has no export named ${exportName} and no default export. ` +
        `It should export one: export const ${exportName} = …`,
    );
  }

  private refuseExtension(): never {
    const {
      module: { key, value },
      exportName,
    } = this;
    const argument = value === undefined ? '' : `'${value}'`;

    return this.entry.refuse(
      'extension-under-fronds',
      `'${key}' is an extension, which a process carries, not a frond. ` +
        `Move it to platform: — import { ${exportName} } from '${key}', then platform: [${exportName}(${argument})].`,
    );
  }
}

/** The fronds a config hands over as code: its module keys and the fronds it built. An extension under `fronds:` refuses. */
export class ConfigModules {
  private readonly settings: FrondSettings;

  constructor(
    entries: FrondEntries | undefined,
    private readonly loader: ModuleLoader = ProjectFile.loader,
  ) {
    this.settings = new FrondSettings(entries);
  }

  async fronds(): Promise<FrondDescriptor[]> {
    const fronds = this.built();
    for (const module of this.settings.modules)
      fronds.push(await new ConfigModule(module, this.loader).frond());

    return fronds;
  }

  private built(): FrondDescriptor[] {
    return this.settings.all.flatMap(({ key, path, descriptor }) => {
      if (descriptor && descriptor.name !== key) {
        new ConfigEntry(`fronds.${path}`).refuse(
          'frond-entry-misnamed',
          `The entry '${path}' holds the frond '${descriptor.name}'. Rename the entry '${descriptor.name}'.`,
        );
      }

      return descriptor ? [descriptor] : [];
    });
  }
}
