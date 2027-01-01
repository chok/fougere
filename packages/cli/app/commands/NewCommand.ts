import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { Project } from '@fougere/core/node';
import ProjectWriter from '../../fronds/scaffold/services/ProjectWriter.js';
import { Command, type Typed } from '../../src/command/Command.js';
import { Composer } from '../../src/composer/Composer.js';
import { OFFERED } from '../../src/composer/Offered.js';
import { ProjectPlan } from '../../src/composer/ProjectPlan.js';
import { PackageManager } from '../../src/scaffold/PackageManager.js';
import { Starters } from '../../src/scaffold/Starters.js';
import { writtenFor } from '../../src/scaffold/WrittenFor.js';

interface Decision {
  plan: ProjectPlan;
  replace: boolean;
}

/** A plan, from the flags or the composer, then one write. */
export default class NewCommand extends Command {
  static override readonly example: string = 'fougere new shop --frond blog --app nuxt';

  static override readonly readsProject = false;

  static override readonly hidden = ['local'];

  private readonly cwd = process.cwd();

  private readonly catalog = { fronds: Starters.fronds, apps: Starters.hosts };

  private readonly hasTerminal = Boolean(process.stdin.isTTY);

  async run(typed: Typed): Promise<void> {
    const around = Project.around(this.cwd);
    if (around.exists()) {
      throw new Error(
        `You are inside the project ${basename(around.root)}.\nTo add to it: fougere add frond ${typed.name || 'billing'} --entity Invoice, or fougere add app next`,
      );
    }
    this.ui.intro();
    const named = typed.local
      ? new PackageManager('pnpm')
      : await writtenFor(typed.packageManager as string | undefined, this.cwd);
    const planned = ProjectPlan.fromFlags(typed);
    const decision = planned
      ? await this.confirm(planned, Boolean(typed.force))
      : await this.compose(typed, named);
    if (!decision) return;

    const { plan, replace } = decision;
    const refusals = plan.refusals(this.catalog, { cwd: this.cwd, replace });
    if (refusals.length) throw new Error(refusals.join('\n'));

    const manager = named ?? (await this.chooseManager(!planned));
    await this.write(plan, manager, { replace, local: Boolean(typed.local) });
    const isInstalled = !planned && (await this.install(plan, manager));

    this.ui.section(
      this.nextSteps(plan, manager, isInstalled)
        .map((line) => `  ${line}`)
        .join('\n'),
      'Next',
    );
    if (!planned)
      this.ui.info(`The same project, with no prompt:\n${plan.command(manager)}`);
    this.ui.outro('Ready.');
  }

  private exists(name: string): boolean {
    return name !== '' && existsSync(join(this.cwd, name));
  }

  /** The flags said it all, except whether a project already there goes. */
  private async confirm(plan: ProjectPlan, force: boolean): Promise<Decision> {
    if (force || !this.exists(plan.name) || !this.hasTerminal)
      return { plan, replace: force };
    if (
      !(await this.ui.confirm({
        message: `${plan.name}/ already exists. Replace it?`,
        initialValue: false,
      }))
    )
      this.ui.cancel('Nothing was written.');

    return { plan, replace: true };
  }

  private async compose(
    { name = '', force }: Typed,
    manager: PackageManager | undefined,
  ): Promise<Decision | undefined> {
    if (!this.hasTerminal) {
      throw new Error(
        'No terminal to ask in. State the project: fougere new shop --frond blog --app nuxt, or --blank for the empty shell.',
      );
    }

    const composed = await new Composer({
      name: String(name),
      catalog: {
        ...this.catalog,
        apps: this.catalog.apps.filter((app) => OFFERED.includes(app)),
      },
      exists: (one) => this.exists(one),
      refusals: (plan, replace) =>
        new ProjectPlan(plan).refusals(this.catalog, { cwd: this.cwd, replace }),
      manager,
    }).ask();

    return (
      composed && {
        plan: new ProjectPlan(composed.plan),
        replace: composed.overwrite || Boolean(force),
      }
    );
  }

  private async chooseManager(canAsk: boolean): Promise<PackageManager> {
    if (!canAsk) {
      this.ui.info(
        'Written for npm: nothing said which package manager. --package-manager states it.',
      );

      return new PackageManager('npm');
    }

    return PackageManager.fromAgent(
      `${await this.ui.select({
        message: 'Which package manager installs it?',
        options: PackageManager.names.map((value) => ({ value })),
        initialValue: 'npm',
      })}/`,
    );
  }

  private async write(
    plan: ProjectPlan,
    manager: PackageManager,
    options: { replace: boolean; local: boolean },
  ): Promise<void> {
    const spinner = this.ui.spinner(`Writing ${plan.name}/`);
    try {
      await new ProjectWriter().write(plan, join(this.cwd, plan.name), {
        ...options,
        manager,
        progress: spinner.update,
      });
    } catch (error) {
      spinner.stop('Nothing was written.');
      throw error;
    }
    spinner.stop(`${plan.name}/ written`);
  }

  private async install(
    { name }: ProjectPlan,
    manager: PackageManager,
  ): Promise<boolean> {
    const isWanted = await this.ui.confirm({
      message: `Install the dependencies now? (${manager.install()})`,
      initialValue: true,
    });

    return (
      isWanted &&
      spawnSync(manager.name, ['install'], {
        cwd: join(this.cwd, name),
        stdio: 'inherit',
      }).status === 0
    );
  }

  private nextSteps(
    { name, fronds, apps }: ProjectPlan,
    manager: PackageManager,
    isInstalled: boolean,
  ): string[] {
    return [
      `cd ${name}`,
      ...(isInstalled ? [] : [manager.install()]),
      ...(apps.length > 1
        ? apps.map((app) => manager.script(`dev:${app.name}`))
        : [manager.script('dev')]),
      ...(fronds.length > 0 ? [manager.bin('fougere explain')] : []),
    ];
  }
}
