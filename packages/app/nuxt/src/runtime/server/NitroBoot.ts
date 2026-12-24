import { getModuleLoader, setModuleLoader } from '@fougere/core/node';
import { configureFougere, releaseFougere, type FougereServerConfig } from '@fougere/app';

export interface NitroBootOptions extends Pick<FougereServerConfig, 'fronds' | 'vocabulary' | 'app' | 'config'> {
  /** What `nuxt.config` says over the config file. */
  overrides?: FougereServerConfig['config'];
  /** The packages and files `fronds:` names, which nothing could import by name once built. */
  modules?: Record<string, Record<string, unknown>>;
}

interface NitroServer {
  hooks: { hook(name: 'close', run: () => Promise<void>): unknown };
}

/** The app of a Nitro server: configured when it starts, booted by its first request, released when it closes. */
export class NitroBoot {
  constructor(private readonly options: NitroBootOptions) {}

  start(nitro: NitroServer): void {
    const { modules = {}, overrides, config, ...hosted } = this.options;
    this.answerImportsWith(modules);
    configureFougere({ ...hosted, host: 'Nuxt', config: { ...config, ...overrides } });
    nitro.hooks.hook('close', () => releaseFougere());
  }

  private answerImportsWith(modules: Record<string, Record<string, unknown>>): void {
    const load = getModuleLoader();
    setModuleLoader((id, options) => (id in modules ? Promise.resolve(modules[id]!) : load(id, options)));
  }
}
