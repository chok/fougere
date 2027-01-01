import { FougereError } from '@fougere/error';
import { Findings } from '../Findings.js';
import { Container } from '@fougere/container';
import type { Registry } from '@fougere/registry';
import { lowerFirst, Visibility, type SchemaView } from '@fougere/schema';
import { LineBuffer } from '../builtin/LineBuffer.js';
import { Logger } from '../builtin/Logger.js';
import LogLine, { LOG_LINE } from '../builtin/LogLine.js';
import { Conventions } from '../config/Conventions.js';
import type { Frond } from '../descriptor/Frond.js';
import { Fronds } from '../descriptor/Fronds.js';
import { SharedTables, type Contradiction } from '../descriptor/SharedTables.js';
import { BootError } from '../BootError.js';
import type { Diagnostic } from '../diagnostic.js';
import type { Reason } from '../Reason.js';
import { operation } from '../slots.js';
import { App } from './App.js';
import { AppDispatch } from './AppDispatch.js';
import { AppLifecycle } from './AppLifecycle.js';
import type { Assembly } from './Assembly.js';
import { AppCard } from './AppCard.js';
import { checking } from './checking.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import type { Extension } from './Extension.js';
import { FrondReader } from './FrondReader.js';
import { InstalledFrond } from './InstalledFrond.js';
import { InstalledTerms } from './InstalledTerms.js';
import { KeyOwners } from './KeyOwners.js';
import { Membership } from './Membership.js';
import type { ModuleType } from './Module.js';
import { Modules } from './Modules.js';
import { RemoteFrond } from './RemoteFrond.js';
import { Remotes } from './Remotes.js';
import { ScopeChecks } from './ScopeChecks.js';
import { seeding } from './seeding.js';
import { ServedProtocols } from './ServedProtocols.js';

/** One boot: what the options describe, read, installed, then raised — or released whole when anything refuses. */
export class AppBoot {
  private readonly options: CreateAppOptions;

  private readonly container = new Container();

  private readonly lifecycle: AppLifecycle;

  private readonly lineBuffer = new LineBuffer();

  private readonly log: Logger;

  private readonly findings: Findings;

  /** Set once the app exists: before that, no extension rose and none has to come down. */
  private app: App | undefined;

  private readonly modules: Modules;

  /** Puts back the terms of the app before it, which goes on when this one does not start. */
  private uninstallTerms = (): void => {};

  constructor(
    options: CreateAppOptions,
    moduleTypes: readonly ModuleType[],
    private readonly registries: readonly Registry<unknown>[] = [],
  ) {
    this.options = {
      ...options,
      extensions: this.lastOfEachName(options.extensions),
      ...(options.remotes && { remotes: this.withoutPrototype(options.remotes) }),
    };
    this.modules = new Modules(moduleTypes, this.options);
    this.lifecycle = new AppLifecycle().add(
      checking(options.pending),
      ...this.modules.extensions(),
      seeding(),
      ...(this.options.extensions ?? []),
    );
    this.log = new Logger('boot:app', { lineBuffer: this.lineBuffer });
    this.findings = new Findings(this.log);
  }

  async run(): Promise<App> {
    try {
      const assembly = await this.assemble();
      await this.install(assembly);
      this.app = new App(assembly, this.lifecycle, this.registries, () => this.release());
      await this.raise(this.app, assembly);

      return this.app;
    } catch (cause) {
      return this.abandon(cause);
    }
  }

  /** Why it would not start, without starting: no extension rises, nothing is opened, sent or written. */
  async refusals(): Promise<readonly Reason[]> {
    try {
      const assembly = await this.assemble();
      await this.install(assembly);
      this.findings.push(...this.scopeRefusals(assembly));

      return this.findings.blocking();
    } catch (cause) {
      if (cause instanceof BootError) return cause.reasons;
      throw cause;
    } finally {
      this.uninstallTerms();
      await this.release();
    }
  }

  /** What an extension's own frond asks for, and a value, come as the app rises: neither is missing yet. */
  private scopeRefusals({ container, fronds, remotes }: Assembly): Diagnostic[] {
    const checks = new ScopeChecks(
      container,
      Fronds.list(fronds.filter((frond) => !frond.fromExtension)),
      remotes,
      new Conventions(this.options.conventions),
      (key) => this.modules.holds(lowerFirst(key)),
    );

    return [...checks.cycles(), ...checks.missingDependencies()];
  }

  private async assemble(): Promise<Assembly> {
    const { options, container, log, findings } = this;
    if (options.vocabulary)
      this.uninstallTerms = InstalledTerms.install(options.vocabulary);
    container.registerValue(
      'Logger',
      new Logger('app', { lineBuffer: this.lineBuffer, during: operation.current }),
    );
    log.debug('builtins registered (Logger)');

    const { fronds, operationModel } = new FrondReader(options, log, this.modules).read();
    this.lifecycle.add(
      ...fronds.flatMap((frond) =>
        (frond.extensions ?? []).map(({ name, extension }) => ({ name, ...extension })),
      ),
    );
    const missingModules = this.modules.missingModules(fronds);
    if (missingModules.length > 0) throw new BootError(missingModules);
    const remotes = await Remotes.open(fronds, options);
    findings.push(...new KeyOwners(fronds).refusals());
    this.findings.settle();

    const entityByName = this.tables(fronds);
    const frondOf = new Map(
      fronds.flatMap((frond) =>
        frond.entities.map((entity) => [entity.name, frond.name] as const),
      ),
    );
    const dispatch = new AppDispatch(log, fronds, () => membership.journal());
    const membership: Membership = new Membership({
      container,
      fronds,
      remotes,
      dispatch,
    });

    const assembly: Assembly = {
      container,
      options,
      log,
      findings,
      fronds,
      operationModel,
      entityByName,
      frondOf,
      remotes,
      membership,
      dispatch,
      hiding: this.hidingEntity(entityByName),
      targetLocks: this.lifecycle.targetLocks(),
      state: this.lifecycle.state(),
      installed: new Map(),
      plugged: [],
      boundPorts: new Set(),
      doorMiddlewaresAt: new Map(),
      lineBuffer: this.lineBuffer,
      modules: this.modules,
    };
    await this.modules.open(assembly);

    return assembly;
  }

  private async install(assembly: Assembly): Promise<void> {
    const { container, fronds, remotes, dispatch, state } = assembly;

    remotes?.serve(container, dispatch, state);
    for (const frond of fronds) await this.installFrond(frond, assembly);

    this.modules.settle();
    this.findings.settle();
    this.findings.push(...this.unboundPorts(assembly));
    this.findings.settle();
  }

  /** A frond that fails once a check refused it is answered by the check, so the ones after it are still judged. */
  private async installFrond(frond: Frond, assembly: Assembly): Promise<void> {
    try {
      await (
        frond.isRemote()
          ? new RemoteFrond(frond, assembly)
          : new InstalledFrond(frond, assembly)
      ).install();
    } catch (failure) {
      if (!this.findings.isBlocking()) throw failure;
    }
  }

  /** Raises the extensions, then judges what the app answers once they have registered what they bring. */
  private async raise(
    app: App,
    { container, fronds, remotes, dispatch }: Assembly,
  ): Promise<void> {
    const { options } = this;
    dispatch.serveSystem('discover', ({ address, invocation }) =>
      invocation.fromAnotherProcess
        ? AppCard.write(app, address.surface)
        : AppCard.forPage(
            app,
            address.surface,
            remotes?.router.pageCards(address.surface),
          ),
    );
    this.modules.raise(app);

    await this.lifecycle.up(app);
    const checks = new ScopeChecks(
      container,
      fronds,
      remotes,
      new Conventions(options.conventions),
    );
    BootError.refuse(checks.missingDependencies());
    BootError.refuse(checks.cycles());
    new ServedProtocols(options.protocols).build(app);
    await this.modules.risen();
    if (!this.lineBuffer.isTaken()) this.lineBuffer.drop();
  }

  private async release(): Promise<void> {
    const { app } = this;
    this.modules.release();
    this.lineBuffer.drop();

    await AppLifecycle.closeAll(
      [
        ...(app ? [() => this.lifecycle.down(app)] : []),
        () => this.container.dispose(),
        () => this.options.onDispose?.(),
      ],
      'refusal(s) while releasing the app',
    );
  }

  private async abandon(cause: unknown): Promise<never> {
    this.uninstallTerms();
    try {
      await this.release();
    } catch (refused) {
      // oxlint-disable-next-line preserve-caught-error -- its `errors` hold both
      throw new AggregateError(
        [cause, ...(refused instanceof AggregateError ? refused.errors : [refused])],
        `The boot failed and could not release everything it had taken: ${FougereError.from(cause).message}`,
      );
    }
    throw cause;
  }

  private tables(fronds: Fronds): Map<string, SchemaView> {
    const { all: tables, contradictions } = new SharedTables(fronds);
    this.findings.push(
      ...contradictions.map((contradiction) => this.contradicted(contradiction)),
    );
    if (!tables.has(LOG_LINE)) tables.set(LOG_LINE, LogLine);

    return tables;
  }

  private hidingEntity(schemas: ReadonlyMap<string, SchemaView>): string | undefined {
    return [...schemas.values()].find((schema) =>
      new Visibility(schema.getFields()).hides(),
    )?.name;
  }

  private contradicted({
    entity,
    field,
    primaries,
    fronds: [one, other],
    filePath,
  }: Contradiction): Diagnostic {
    const [onePrimary, otherPrimary] = (primaries ?? []).map((name) =>
      name === undefined ? 'no primary()' : `${name} as its primary()`,
    );

    return {
      severity: 'blocking',
      code: 'table-contradicted',
      subject: field === undefined ? entity : `${entity}.${field}`,
      filePath,
      message:
        field === undefined
          ? `The fronds '${one}' and '${other}' both declare ${entity}, '${one}' with ${onePrimary} and '${other}' with ${otherPrimary}. ` +
            'They are two views of one table, and a table has one primary field: declare the same one in both.'
          : `The fronds '${one}' and '${other}' both declare ${entity}.${field}, differently. They are two views of one ` +
            `table, and one column has one shape: declare ${field} the same way in both, or leave it out of one.`,
    };
  }

  private unboundPorts({ boundPorts }: Assembly): Diagnostic[] {
    return Object.keys(this.options.ports ?? {})
      .filter((port) => !boundPorts.has(port))
      .map((port) => ({
        severity: 'warning',
        code: 'port-unbound',
        subject: `ports.${port}`,
        filePath: 'fougere.config.ts',
        message: `It is in fougere.config.ts, but no class extends ${port}. Check the spelling, or remove the entry.`,
      }));
  }

  /** One replaced by its name is not there: neither what it does nor the fronds it brings. */
  private lastOfEachName(extensions: CreateAppOptions['extensions'] = []): Extension[] {
    return [
      ...new Map(
        extensions
          .filter((extension) => extension !== undefined)
          .map((extension) => [extension.name, extension]),
      ).values(),
    ];
  }

  /** A frond may be called `constructor`: a table without a prototype answers for its own names alone. */
  private withoutPrototype(
    remotes: Readonly<Record<string, string>>,
  ): Record<string, string> {
    return Object.assign(Object.create(null) as Record<string, string>, remotes);
  }
}
