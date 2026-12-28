import { Findings } from '../Findings.js';
import { createContainer, type Container } from '@fougere/container';
import type { Registry } from '@fougere/registry';
import { Boundary, lowerFirst, type SchemaView } from '@fougere/schema';
import { LineBuffer } from '../builtin/LineBuffer.js';
import { Logger } from '../builtin/Logger.js';
import LogLine, { LOG_LINE } from '../builtin/LogLine.js';
import { resolveConventions } from '../config/Conventions.js';
import type { Frond } from '../descriptor/Frond.js';
import { Fronds } from '../descriptor/Fronds.js';
import { SharedTables, type Contradiction } from '../descriptor/SharedTables.js';
import { BootError } from '../BootError.js';
import type { Diagnostic } from '../diagnostic.js';
import type { Reason } from '../Reason.js';
import { answerAt, type DoorCycle } from '../entry/door.js';
import { operation, request } from '../slots.js';
import type { Storage } from '../storage/Storage.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import { listens } from '../wire/Emit.js';
import type { Plugged } from '../wire/Plugged.js';
import type { App } from './App.js';
import { AppDispatch } from './AppDispatch.js';
import { AppLifecycle, checking, closeAll } from './AppLifecycle.js';
import type { Assembly } from './Assembly.js';
import { AppCard } from './AppCard.js';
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
import { seeding } from './seed.js';
import { ServedProtocols } from './ServedProtocols.js';

/** One boot: what the options describe, read, installed, then raised — or released whole when anything refuses. */
export class AppBoot {
  private readonly options: CreateAppOptions;

  private readonly container: Container;

  private readonly lifecycle: AppLifecycle;

  private readonly lineBuffer = new LineBuffer();

  private readonly log: Logger;

  private readonly findings: Findings;

  /** Set once the app exists: before that, no extension rose and none has to come down. */
  private app: App | undefined;

  private readonly modules: Modules;

  /** Puts back the terms of the app before it, which goes on when this one does not start. */
  private uninstallTerms = (): void => {};

  constructor(options: CreateAppOptions, moduleTypes: readonly ModuleType[], private readonly registries: readonly Registry<unknown>[] = []) {
    this.options = { ...options, extensions: this.lastOfEachName(options.extensions), ...(options.remotes && { remotes: this.withoutPrototype(options.remotes) }) };
    this.modules = new Modules(moduleTypes, this.options);
    this.container = (options.createContainer ?? createContainer)();
    this.lifecycle = new AppLifecycle().add(checking(options.pending), ...this.modules.extensions(), seeding(), ...(this.options.extensions ?? []));
    this.log = new Logger('boot:app', { lineBuffer: this.lineBuffer });
    this.findings = new Findings(this.log);
  }

  async run(): Promise<App> {
    try {
      const assembly = await this.assemble();
      await this.install(assembly);
      this.app = this.createApp(assembly);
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
    const checks = new ScopeChecks(container, Fronds.list(fronds.filter((frond) => !frond.fromExtension)), remotes, resolveConventions(this.options.conventions), (key) => this.modules.holds(lowerFirst(key)));

    return [...checks.cycles(), ...checks.missingDependencies()];
  }

  private async assemble(): Promise<Assembly> {
    const { options, container, log, findings } = this;
    if (options.vocabulary) this.uninstallTerms = InstalledTerms.install(options.vocabulary);
    container.registerValue('Logger', new Logger('app', { lineBuffer: this.lineBuffer, during: operation.current }));
    log.debug('builtins registered (Logger)');

    const { fronds, operationModel } = new FrondReader(options, log, this.modules).read();
    this.lifecycle.add(...fronds.flatMap((frond) => (frond.extensions ?? []).map(({ name, extension }) => ({ name, ...extension }))));
    const missingModules = this.modules.missingModules(fronds);
    if (missingModules.length > 0) throw new BootError(missingModules);
    const remotes = await Remotes.open(fronds, options);
    findings.push(...new KeyOwners(fronds).refusals());
    this.findings.settle();

    const entityByName = this.tables(fronds);
    const frondOf = new Map(fronds.flatMap((frond) => frond.entities.map((entity) => [entity.name, frond.name] as const)));
    const dispatch = new AppDispatch(log, fronds, () => membership.journal());
    const membership: Membership = new Membership({ container, fronds, remotes, dispatch });

    const assembly: Assembly = {
      container, options, log, findings, fronds, operationModel, entityByName, frondOf, remotes, membership, dispatch,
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
      await (frond.isRemote() ? new RemoteFrond(frond, assembly) : new InstalledFrond(frond, assembly)).install();
    } catch (failure) {
      if (!this.findings.isBlocking()) throw failure;
    }
  }

  /** Raises the extensions, then judges what the app answers once they have registered what they bring. */
  private async raise(app: App, { container, fronds, remotes, dispatch }: Assembly): Promise<void> {
    const { options } = this;
    dispatch.serveSystem('discover', ({ address, invocation }) =>
      (invocation.fromAnotherProcess ? AppCard.write(app, address.surface) : AppCard.forPage(app, address.surface, remotes?.router.pageCards(address.surface))));
    this.modules.raise(app);

    await this.lifecycle.up(app);
    const checks = new ScopeChecks(container, fronds, remotes, resolveConventions(options.conventions));
    BootError.refuse(checks.missingDependencies());
    BootError.refuse(checks.cycles());
    new ServedProtocols(options.protocols).build(app);
    await this.modules.risen();
    if (!this.lineBuffer.isTaken()) this.lineBuffer.drop();
  }

  /** The app its caller holds: plain functions, which may be taken off it one by one. */
  private createApp({ container, fronds, dispatch, membership, remotes, plugged, doorMiddlewaresAt }: Assembly): App {
    const { options, lifecycle } = this;
    const release = () => this.release();
    const cycle: DoorCycle = {
      enterRequest: (entered, fn) => request.within(entered, fn),
      lifecycle: dispatch.lifecycle,
      middlewaresAt: (address) => doorMiddlewaresAt.get(address) ?? [],
      keeping: this.modules.atDoor(),
    };

    return {
      name: options.name ?? 'app',
      container,
      fronds,
      protocols: options.protocols ?? {},
      remotes: Object.freeze(this.withoutPrototype(options.remotes ?? {})),
      dispatch: (call) => dispatch.dispatcher.dispatch(call),
      local: dispatch.localDispatcher,
      resolve: (name) => membership.resolve(name),
      schemaFor: (entity) => membership.schemaFor(entity),
      facadeFor: (address, surface) => membership.facadeFor(address, surface),
      operationsFor: (address, surface) => membership.operationsFor(address, surface),
      storageFor: <T>(entity: string) => membership.storageFor(entity) as Storage<T> | undefined,
      presenterFor: (entity) => membership.presenterFor(entity),
      listensTo: () => [],
      listens: async (address, op, surface) => {
        const read = membership.operationsFor(address, surface)?.get(op);
        if (read) return listens(read);
        const route = await remotes?.router.onSurface(surface).then((router) => router.route(address)).catch(() => undefined);

        return route?.listening.has(op) ?? false;
      },
      deliver: async (event) => { throw new Error(`Nothing in this app takes events, so ${event} was not delivered.`); },
      extensionPoints: () => [
        ...this.namedPoints(),
        ...plugged,
        { point: 'extension', by: 'name', answers: lifecycle.names() },
      ],
      dispose: release,
      [Symbol.asyncDispose]: release,
      drain: (timeoutMs) => dispatch.inFlight.drain(timeoutMs),
      inFlight: () => dispatch.inFlight.count,
      serveRpc: (name, answer) => dispatch.serveRpc(name, answer),
      targetLocks: lifecycle.targetLocks(),
      mounts: lifecycle.mounts(),
      extensions: () => lifecycle.names(),
      observe: (observer) => dispatch.lifecycle.add(observer),
      answer: (door, received) => answerAt(door, received, cycle),
      within: (context) => dispatch.within(context),
      use: (...args: [AppMiddleware] | [string, AppMiddleware]) => (args.length === 1
        ? dispatch.use(args[0])
        : dispatch.use(args[1], args[0])),
      ...this.modules.answers(),
    };
  }

  private namedPoints(): Plugged[] {
    return this.registries
      .map(({ label, names }): Plugged => ({ point: label, by: 'name', answers: names }))
      .sort((one, other) => one.point.localeCompare(other.point));
  }

  private async release(): Promise<void> {
    const { app } = this;
    this.modules.release();
    this.lineBuffer.drop();

    await closeAll([
      ...(app ? [() => this.lifecycle.down(app)] : []),
      () => this.container.dispose(),
      () => this.options.onDispose?.(),
    ], 'refusal(s) while releasing the app');
  }

  private async abandon(cause: unknown): Promise<never> {
    this.uninstallTerms();
    try {
      await this.release();
    } catch (refused) {
      // oxlint-disable-next-line preserve-caught-error -- its `errors` hold both
      throw new AggregateError(
        [cause, ...(refused instanceof AggregateError ? refused.errors : [refused])],
        `The boot failed and could not release everything it had taken: ${(cause as Error)?.message ?? String(cause)}`,
      );
    }
    throw cause;
  }

  private tables(fronds: Fronds): Map<string, SchemaView> {
    const { all: tables, contradictions } = new SharedTables(fronds);
    this.findings.push(...contradictions.map((contradiction) => this.contradicted(contradiction)));
    if (!tables.has(LOG_LINE)) tables.set(LOG_LINE, LogLine);

    return tables;
  }

  private hidingEntity(schemas: ReadonlyMap<string, SchemaView>): string | undefined {
    const isHiding = (schema: SchemaView) => Object.values(schema.getFields()).some((field) => Boundary.of(field).writeOnly());

    return [...schemas.values()].find(isHiding)?.name;
  }

  private contradicted({ entity, field, fronds: [one, other], filePath }: Contradiction): Diagnostic {
    return {
      severity: 'blocking',
      code: 'table-contradicted',
      subject: `${entity}.${field}`,
      filePath,
      message: `The fronds '${one}' and '${other}' both declare ${entity}.${field}, differently. They are two views of one `
        + `table, and one column has one shape: declare ${field} the same way in both, or leave it out of one.`,
    };
  }

  private unboundPorts({ boundPorts }: Assembly): Diagnostic[] {
    return Object.keys(this.options.ports ?? {}).filter((port) => !boundPorts.has(port)).map((port) => ({
      severity: 'warning',
      code: 'port-unbound',
      subject: `ports.${port}`,
      filePath: 'fougere.config.ts',
      message: `It is in fougere.config.ts, but no class extends ${port}. Check the spelling, or remove the entry.`,
    }));
  }

  /** One replaced by its name is not there: neither what it does nor the fronds it brings. */
  private lastOfEachName(extensions: CreateAppOptions['extensions'] = []): Extension[] {
    return [...new Map(extensions.filter((extension) => extension !== undefined).map((extension) => [extension.name, extension])).values()];
  }

  /** A frond may be called `constructor`: a table without a prototype answers for its own names alone. */
  private withoutPrototype(remotes: Readonly<Record<string, string>>): Record<string, string> {
    return Object.assign(Object.create(null) as Record<string, string>, remotes);
  }
}
