import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { lowerFirst } from '@fougere/core/contract';
import { Conventions } from '@fougere/core';
import { Project } from '@fougere/core/node';
import ProjectWriter from '../../fronds/scaffold/services/ProjectWriter.js';
import { Command, type Typed } from '../../src/command/Command.js';
import { ProjectPlan } from '../../src/composer/ProjectPlan.js';
import { FrondSource } from '../../src/scaffold/FrondSource.js';
import { PackageManager } from '../../src/scaffold/PackageManager.js';
import { Starters } from '../../src/scaffold/Starters.js';
import { Workspace } from '../../src/scaffold/Workspace.js';
import { writtenFor } from '../../src/scaffold/WrittenFor.js';

/** One more frond, or one more app, in the project around. */
export default class AddCommand extends Command {
  static override readonly example: string = 'fougere add frond billing --entity Invoice';

  private static readonly CLASS = /^[A-Z][A-Za-z0-9]*$/;

  async run({ kind, name, entity }: Typed): Promise<void> {
    if (kind !== 'app' && kind !== 'frond')
      throw new Error(`fougere add takes a frond or an app, not '${String(kind)}'.`);

    return kind === 'app'
      ? this.addApp(String(name))
      : this.addFrond(String(name), entity as string | undefined);
  }

  private async addFrond(name: string, entity: string | undefined): Promise<void> {
    const root = this.projectRoot();
    const config = await new Project(root).config();
    const source = new FrondSource(root, name, new Conventions(config.conventions));
    ProjectPlan.refusePiece('fronds', name);
    if (source.exists()) throw new Error(`The project already has a frond ${name}.`);
    if (!entity)
      throw new Error(
        `What does ${name} hold? Name it: fougere add frond ${name} --entity Invoice`,
      );

    if (!AddCommand.CLASS.test(entity))
      throw new Error(
        `'${entity}' is not a class name: a capital letter, then letters and digits, Invoice.`,
      );
    const owner = source.servedBy(entity);
    if (owner)
      throw new Error(
        `The frond ${owner} serves ${entity} already. Give this one another name.`,
      );

    for (const path of source.write(entity)) this.ui.step(path);
    const address = lowerFirst(entity);
    this.ui.success(
      `${name} serves ${['list', 'findById', 'create', 'update', 'delete'].map((operation) => `${address}.${operation}`).join(', ')}.`,
    );
    if (Object.keys(config.sources ?? {}).length > 0)
      this.ui.section('  fougere migrate --latest --apply', 'Next');
  }

  private async addApp(typed: string): Promise<void> {
    const root = this.projectRoot();
    const [{ template, name }] = ProjectPlan.fromFlags({ app: typed })!.apps as [
      { template: string; name: string },
    ];
    ProjectPlan.refusePiece('apps', name);
    if (!Starters.hosts.includes(template))
      throw new Error(
        `No app is written for '${template}'. There is ${Starters.hosts.join(', ')}.`,
      );
    if (existsSync(join(root, 'apps', name)))
      throw new Error(
        `apps/${name}/ already exists. Name it otherwise: fougere add app ${template}:web`,
      );
    const manager = (await writtenFor(undefined, root)) ?? new PackageManager('npm');

    const spinner = this.ui.spinner(`Writing apps/${name}/`);
    try {
      await new ProjectWriter().addTo(
        new Workspace(root),
        template,
        name,
        manager,
        spinner.update,
      );
    } catch (error) {
      spinner.stop('Nothing was added.');
      throw error;
    }
    spinner.stop(`apps/${name}/ written`);
    this.ui.section(
      [manager.install(), manager.script(`dev:${name}`)]
        .map((line) => `  ${line}`)
        .join('\n'),
      'Next',
    );
  }
}
