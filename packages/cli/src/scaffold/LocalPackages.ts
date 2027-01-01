import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CliPackage } from '../CliPackage.js';
import { Manifest } from './Manifest.js';
import type { Workspace } from './Workspace.js';

/** The `@fougere/*` packages of the monorepo this runs from, which `fougere new --local` links a project to. */
export class LocalPackages {
  private readonly byName: ReadonlyMap<string, Manifest>;

  constructor(directory = CliPackage.siblings()) {
    const found = directory === undefined ? [] : this.within(directory);
    this.byName = new Map(
      found.flatMap((manifest) => {
        const { name } = manifest.read();

        return name?.startsWith('@fougere/') ? [[name, manifest] as const] : [];
      }),
    );
  }

  link(workspace: Workspace): void {
    const manifests = workspace.manifests();
    const linked = new Set(
      manifests
        .flatMap((manifest) => manifest.installs())
        .flatMap((name) => this.byName.get(name) ?? []),
    );
    for (const manifest of manifests) {
      manifest.changeRanges((name) => {
        const local = this.byName.get(name);

        return local && `link:${local.directory}`;
      });
    }
    this.sharePeers(workspace, linked);
  }

  /** A linked package keeps its own copy of each peer, so the project is given the same one: two copies of Vue are two Vues. */
  private sharePeers(workspace: Workspace, linked: ReadonlySet<Manifest>): void {
    const shared = new Map<string, string>();
    for (const manifest of linked) {
      for (const peer of Object.keys(manifest.read().peerDependencies ?? {})) {
        const copy = this.copyIn(manifest, peer);
        if (copy && !peer.startsWith('@fougere/') && !shared.has(peer))
          shared.set(peer, copy.directory);
      }
    }
    if (shared.size === 0) return;

    const installed = workspace
      .manifests()
      .slice(1)
      .flatMap((manifest) => manifest.installs());
    for (const name of installed.filter(
      (one) => !one.startsWith('@fougere/') && !shared.has(one),
    )) {
      const copy = [...linked, ...this.byName.values()]
        .map((manifest) => this.copyIn(manifest, name))
        .find((one) =>
          Object.keys(one?.read().peerDependencies ?? {}).some((peer) =>
            shared.has(peer),
          ),
        );
      if (copy) shared.set(name, copy.directory);
    }

    const path = join(workspace.directory, 'pnpm-workspace.yaml');
    const text = readFileSync(path, 'utf8').trimEnd();
    const overrides = [...shared].map(
      ([name, directory]) =>
        `  ${name.includes('/') ? `'${name}'` : name}: link:${directory}`,
    );
    const added = overrides.filter(
      (line) => !text.includes(`\n${line.slice(0, line.indexOf(': '))}: `),
    );
    writeFileSync(
      path,
      /^overrides:$/m.test(text)
        ? `${text.replace(/^overrides:$/m, ['overrides:', ...added].join('\n'))}\n`
        : `${text}\n\noverrides:\n${overrides.join('\n')}\n`,
    );
  }

  private copyIn({ directory }: Manifest, name: string): Manifest | undefined {
    const copy = new Manifest(join(directory, 'node_modules', name));

    return copy.exists() ? copy : undefined;
  }

  /** The packages of a directory, and those of a family one level below. */
  private within(directory: string, isFamily = false): Manifest[] {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name !== 'node_modules')
      .flatMap((entry) => {
        const manifest = new Manifest(join(directory, entry.name));
        if (manifest.exists()) return [manifest];

        return isFamily || !existsSync(manifest.directory)
          ? []
          : this.within(manifest.directory, true);
      });
  }
}
