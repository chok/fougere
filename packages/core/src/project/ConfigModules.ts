import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { ConfigEntry } from '../ConfigEntry.js';
import { isExtension } from '../descriptor/ExtensionEntry.js';
import { statesPackage, type FrondEntries } from '../config/FrondEntries.js';
import { keyedFrondEntries, namedModules, type NamedModule } from '../config/KeyedFrondEntry.js';
import { getModuleLoader, type ModuleLoader } from '../loader.js';

function exportedBy(specifier: string): string {
  const last = specifier.split('/').at(-1) ?? specifier;

  return last.replace(/\.[cm]?[jt]s$/, '');
}

const UNREACHABLE = new Set(['ERR_MODULE_NOT_FOUND', 'ERR_PACKAGE_PATH_NOT_EXPORTED']);

async function importedFor(module: NamedModule, loader: ModuleLoader): Promise<Record<string, unknown>> {
  try {
    return await loader(module.key) as Record<string, unknown>;
  } catch (cause) {
    if (!UNREACHABLE.has((cause as { code?: string })?.code ?? '')) throw cause;
    const named = module.path === module.key ? `'${module.key}'` : `'${module.path}' extends '${module.key}'`;
    throw new ConfigEntry(`fronds.${module.path}`).refuse('module-not-found', `The entry ${named}, which this project cannot import. `
      + 'Install the package that provides it, or check the spelling.', cause);
  }
}

/** The fronds a config hands over as code: its module keys and the fronds it built. An extension under `fronds:` refuses. */
export async function configModules(
  entries: FrondEntries | undefined,
  loader: ModuleLoader = getModuleLoader(),
): Promise<{ fronds: FrondDescriptor[] }> {
  const fronds: FrondDescriptor[] = [];

  for (const entry of keyedFrondEntries(entries)) {
    if (!entry.descriptor) continue;
    if (entry.descriptor.name !== entry.key) {
      new ConfigEntry(`fronds.${entry.path}`).refuse(
        'frond-entry-misnamed',
        `The entry '${entry.path}' holds the frond '${entry.descriptor.name}'. Rename the entry '${entry.descriptor.name}'.`,
      );
    }
    fronds.push(entry.descriptor);
  }

  for (const module of namedModules(entries)) {
    const imported = await importedFor(module, loader);
    const name = exportedBy(module.key);
    const factory = imported[name] ?? imported.default;
    if (typeof factory !== 'function') {
      return new ConfigEntry(`fronds.${module.path}`).refuse(
        'module-without-frond',
        `'${module.key}' has no export named ${name} and no default export. `
        + `It should export one: export const ${name} = …`,
      );
    }

    const exported = (factory as (argument?: unknown) => unknown)(module.value);
    if (isExtension(exported)) {
      const argument = module.value === undefined ? '' : `'${module.value}'`;
      new ConfigEntry(`fronds.${module.path}`).refuse(
        'extension-under-fronds',
        `'${module.key}' is an extension, which a process carries, not a frond. `
        + `Move it to platform: — import { ${name} } from '${module.key}', then platform: [${name}(${argument})].`,
      );
    }
    if (statesPackage(module.key)) fronds.push({ ...(exported as FrondDescriptor), name: module.key });
    else fronds.push(exported as FrondDescriptor);
  }

  return { fronds };
}
