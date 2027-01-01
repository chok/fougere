import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { addServerPlugin, addTemplate } from '@nuxt/kit';
import type { Nuxt } from '@nuxt/schema';
import { Topology } from '@fougere/core';
import { NAMES, FacadeModule, NamesModule } from '@fougere/core/node';
import type { NuxtProject } from '../project/NuxtProject.js';
import { BootFile } from './BootFile.js';

/** What the module writes for the app: its fronds, the facades a page imports, the names an editor offers, and its boot. */
export class GeneratedFiles {
  constructor(
    private readonly project: NuxtProject,
    private readonly runtime: (path: string) => string,
  ) {}

  writeIn(nuxt: Nuxt): void {
    this.writeNames();
    nuxt.options.alias['@fronds/facade'] = this.writeFacade(nuxt.options.buildDir);
    addServerPlugin(this.writeBoot(this.project.fronds.file ?? this.writeFronds()));
  }

  private writeNames(): void {
    const file = join(this.project.root, NAMES);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, new NamesModule(this.project.fronds.scan).text);
  }

  private writeFacade(buildDir: string): string {
    const filename = 'fougere-facade.ts';
    const outFile = join(buildDir, filename);
    const remotes = new Topology(this.project.config).addresses();

    return this.write(
      filename,
      FacadeModule.fromScan(this.project.fronds.scan, { outFile, remotes }).text,
    );
  }

  private writeFronds(): string {
    return this.write('fougere-fronds.ts', this.project.fronds.statement);
  }

  private writeBoot(fronds: string): string {
    const { root, app, config, configFile, overrides } = this.project;

    return this.write(
      'fougere-boot.ts',
      new BootFile({
        boot: this.runtime('server/NitroBoot'),
        root,
        app,
        fronds,
        config,
        configFile,
        overrides,
      }).text,
    );
  }

  private write(filename: string, text: string): string {
    return addTemplate({ filename, write: true, getContents: () => text }).dst;
  }
}
