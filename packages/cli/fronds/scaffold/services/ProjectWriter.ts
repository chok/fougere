import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { Conventions } from '@fougere/core';
import { FACADE, REMOTES } from '@fougere/core/node';
import type { Plan } from '../../../src/composer/Plan.js';
import { AppShell } from '../../../src/scaffold/AppShell.js';
import { LocalPackages } from '../../../src/scaffold/LocalPackages.js';
import { Manifest } from '../../../src/scaffold/Manifest.js';
import { PackageManager } from '../../../src/scaffold/PackageManager.js';
import type { Scaffold } from '../../../src/scaffold/Scaffold.js';
import { Starters } from '../../../src/scaffold/Starters.js';
import { Workspace } from '../../../src/scaffold/Workspace.js';
import Shell from './Shell.js';

interface WriteOptions {
  /** Links `@fougere/*` to the monorepo this runs from. */
  local?: boolean;
  replace?: boolean;
  manager?: PackageManager;
  progress?: (step: string) => void;
}

/** Writes a project: its root, its fronds, its apps. */
export default class ProjectWriter {
  constructor(private shell: Shell = new Shell()) {}

  /** Writes the whole plan or nothing; `replace` removes what the destination held only once every piece landed. */
  async write(
    plan: Plan,
    directory: string,
    {
      local = false,
      replace = false,
      manager = PackageManager.fromAgent(),
      progress = () => {},
    }: WriteOptions = {},
  ): Promise<void> {
    if (existsSync(directory) && !replace)
      throw new Error(`${basename(directory)}/ already exists.`);

    const staged = mkdtempSync(join(dirname(directory), `.${basename(directory)}-`));
    try {
      await this.fill(
        staged,
        plan,
        local ? new PackageManager('pnpm') : manager,
        progress,
      );
      const workspace = new Workspace(staged);
      if (local) new LocalPackages().link(workspace);
      else workspace.pinVersions();
    } catch (error) {
      rmSync(staged, { recursive: true, force: true });
      throw error;
    }

    rmSync(directory, { recursive: true, force: true });
    renameSync(staged, directory);
  }

  /** The root: `fougere.config.ts`, the fronds' tsconfig, the agents' guidance in the words of the package manager. */
  createWorkspace(
    directory: string,
    name: string,
    manager: PackageManager = PackageManager.fromAgent(),
  ): Workspace {
    Starters.workspace.copyTo(directory, {
      rewrite: (text) =>
        text.replace(/__run__ ([\w:]+)/g, (_, script: string) => manager.script(script)),
    });
    const workspace = new Workspace(directory);
    workspace.manifest.change((content) => {
      content.name = name;
    });

    return workspace;
  }

  /** An app under `apps/<name>`: its host's own shell, then what Fougere adds to it. */
  async addApp(
    workspace: Workspace,
    host: string,
    name: string,
    manager: PackageManager,
    progress: (step: string) => void = () => {},
  ): Promise<void> {
    const starter = Starters.app(host);
    const directory = join(workspace.directory, 'apps', name);
    const scaffold = this.scaffoldOf(starter.directory);
    if (scaffold?.create) {
      progress(`Writing apps/${name} with ${scaffold.create[0]}`);
      mkdirSync(dirname(directory), { recursive: true });
      await this.shell.create(scaffold.create, dirname(directory), name, manager);
      progress(`Adding Fougere to apps/${name}`);
      const [fronds, remotes, facade] = [Conventions.default.fronds, REMOTES, FACADE].map(
        (path) => join(workspace.directory, path),
      ) as [string, string, string];
      new AppShell(directory, { fronds, remotes, facade }).add(scaffold);
    }

    starter.copyTo(directory, { except: 'scaffold.json' });
    const manifest = new Manifest(directory);
    if (manifest.exists())
      manifest.change((content) => {
        content.name = name;
      });
    workspace.holdApps();
  }

  /** One more app in a project that exists: its files stay as they are, and nothing is left of an app that could not be written. */
  async addTo(
    workspace: Workspace,
    host: string,
    name: string,
    manager: PackageManager,
    progress: (step: string) => void = () => {},
  ): Promise<void> {
    const directory = join(workspace.directory, 'apps', name);
    try {
      await this.addApp(workspace, host, name, manager, progress);
    } catch (error) {
      rmSync(directory, { recursive: true, force: true });
      throw error;
    }
    workspace.addScripts([name], manager);
    workspace.admitApps(manager);
    if (workspace.isLinked()) new LocalPackages().link(workspace);
    else workspace.pinVersions();
  }

  private async fill(
    directory: string,
    plan: Plan,
    manager: PackageManager,
    progress: (step: string) => void,
  ): Promise<void> {
    progress('Writing the workspace');
    const workspace = this.createWorkspace(directory, plan.name, manager);
    for (const { template, name } of plan.fronds) {
      progress(`Adding the ${name} frond`);
      Starters.frond(template).copyTo(join(directory, Conventions.default.fronds, name));
    }
    for (const { template, name } of plan.apps)
      await this.addApp(workspace, template, name, manager, progress);
    this.addExamples(directory, plan);
    workspace.addScripts(
      plan.apps.map(({ name }) => name),
      manager,
    );
    workspace.settle(manager);
  }

  /** The page of each frond, in each app whose host has one for it. */
  private addExamples(directory: string, { fronds, apps }: Plan): void {
    for (const frond of fronds) {
      for (const app of apps) {
        const example = Starters.example(frond.template, app.template);
        if (example.exists())
          example.copyTo(join(directory, 'apps', app.name), {
            rewrite: (text) => text.replaceAll('__frond__', frond.name),
          });
      }
    }
  }

  private scaffoldOf(starter: string): Scaffold | undefined {
    const path = join(starter, 'scaffold.json');

    return existsSync(path)
      ? (JSON.parse(readFileSync(path, 'utf8')) as Scaffold)
      : undefined;
  }
}
