import { addImports, addPlugin, addServerHandler, addServerImportsDir } from '@nuxt/kit';
import { ConfigEntry, Protocols } from '@fougere/core';
import type { NuxtProject } from '../project/NuxtProject.js';

/** What the module adds to a Nuxt app: the functions a page calls, and the requests the server answers. */
export class AppSurface {
  constructor(
    private readonly project: NuxtProject,
    private readonly runtime: (path: string) => string,
  ) {}

  add(): void {
    this.addToPages();
    this.addToServer();
  }

  private addToPages(): void {
    addImports([
      { name: 'facade', from: '@fougere/app/client' },
      { name: 'useQuery', from: this.runtime('composables/useFougereData') },
      { name: 'useCommand', from: this.runtime('composables/useFougereData') },
      { name: 'useFormFor', from: this.runtime('composables/useFormFor') },
      { name: 'useCurrentUser', from: this.runtime('composables/useCurrentUser') },
    ]);
    addPlugin({ src: this.runtime('plugins/session.server'), mode: 'server' });
  }

  private addToServer(): void {
    addServerImportsDir(this.runtime('server/utils'));
    addServerHandler({ middleware: true, handler: this.runtime('server/mounts') });
    addServerHandler({ middleware: true, handler: this.runtime('server/session') });

    const answer = this.runtime('server/answer');
    addServerHandler({ route: '/_fougere/call', method: 'post', handler: answer });
    addServerHandler({ route: '/_fougere/call/**', method: 'post', handler: answer });
    for (const route of this.protocolRoutes()) {
      addServerHandler({ route, handler: answer });
      addServerHandler({ route: `${route}/**`, handler: answer });
    }
  }

  private protocolRoutes(): string[] {
    return Object.entries(this.project.config.protocols ?? {}).flatMap(
      ([name, options]) => {
        const route = new ConfigEntry(`protocols.${name}`)
          .named(Protocols, name)
          .mountedAt?.(options);

        return route === undefined ? [] : [route];
      },
    );
  }
}
