import { Findings } from '../Findings.js';
import { Key } from '../wire/Key.js';
import { createContainer, type Container } from '@fougere/container';
import { Registry } from '@fougere/registry';
import { Boundary, type SchemaView } from '@fougere/schema';
import { LineBuffer } from '../builtin/LineBuffer.js';
import { Logger } from '../builtin/Logger.js';
import LogLine, { CARRIES_LINE, LOG_LINE } from '../builtin/LogLine.js';
import { resolveConventions } from '../config/Conventions.js';
import type { Frond } from '../descriptor/Frond.js';
import type { Fronds } from '../descriptor/Fronds.js';
import { tablesOf, type Contradiction } from '../descriptor/tables.js';
import { BootError } from '../BootError.js';
import type { Diagnostic } from '../diagnostic.js';
import { answerAt, type DoorCycle } from '../entry/door.js';
import { Emissions } from '../module/fact/Emissions.js';
import { AppRowHosts } from '../module/relation/AppRowHosts.js';
import { RelationReadings } from '../module/relation/RelationReadings.js';
import { Relations } from '../module/relation/Relations.js';
import { StateKeeping } from '../module/state/StateKeeping.js';
import { States } from '../module/state/States.js';
import { valuing } from '../module/value/valuing.js';
import { operation, request } from '../slots.js';
import type { Storage } from '../storage/Storage.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import { listens, type Emit } from '../wire/Emit.js';
import { addressOf } from '../wire/Facade.js';
import type { Plugged } from '../wire/Plugged.js';
import type { App } from './App.js';
import { AppDispatch } from './AppDispatch.js';
import { AppLifecycle, checking, closeAll } from './AppLifecycle.js';
import type { Assembly } from './Assembly.js';
import { AppCard } from './AppCard.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import { FrondReader } from './FrondReader.js';
import { InstalledFrond } from './InstalledFrond.js';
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

  private stopAnnouncing: (() => void) | undefined;

  constructor(options: CreateAppOptions, private readonly modules: readonly ModuleType[]) {
    this.options = options.remotes ? { ...options, remotes: this.withoutPrototype(options.remotes) } : options;
    this.container = (options.createContainer ?? createContainer)();
    this.lifecycle = new AppLifecycle().add(checking(options.pending), valuing(options.values), seeding(), ...(options.extensions ?? []));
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

  /** Everything the fronds are installed into. */
  private async assemble(): Promise<Assembly> {
    const { options, container, log, findings } = this;
    container.registerValue('Logger', new Logger('app', { lineBuffer: this.lineBuffer, during: operation.current }));
    log.debug('builtins registered (Logger)');

    const state = States.declared(options.state);
    const { fronds, operationModel } = new FrondReader(options, log, States.frondsOf(state)).read();
    this.lifecycle.add(...fronds.flatMap((frond) => (frond.extensions ?? []).map(({ name, extension }) => ({ name, ...extension }))));
    const remotes = await Remotes.open(fronds, options);
    findings.push(...new KeyOwners(fronds).refusals());
    this.findings.settle();

    const entityByName = this.tables(fronds);
    const frondOf = new Map(fronds.flatMap((frond) => frond.entities.map((entity) => [entity.name, frond.name] as const)));
    const dispatch = new AppDispatch(log, fronds, () => rowHosts.openJournal());
    const membership = new Membership({ container, fronds, remotes, dispatch, log });
    const storageOf = (entity: string, field?: string) => membership.storageFor(entity, field);
    const locks = this.lifecycle.targetLocks()?.open(options);
    const rowHosts: AppRowHosts = new AppRowHosts({
      fronds, container, options, remotes, entityByName, frondOf, storageOf, lockIn: (source) => locks?.in(source),
    });
    const emissions = new Emissions({
      fronds, container, shapes: entityByName, log: new Logger('boot:app'), findings, carrier: options.onEmit, remote: remotes?.router,
    });

    const assembly: Assembly = {
      container, options, log, findings, fronds, operationModel, entityByName, frondOf, remotes, membership, dispatch, emissions, rowHosts,
      hiding: this.hidingEntity(entityByName),
      relations: new Relations(rowHosts),
      relationChecks: [],
      keeping: await StateKeeping.open(state, storageOf, findings),
      state: this.lifecycle.state(),
      installed: new Map(),
      plugged: [],
      boundPorts: new Set(),
      doorMiddlewaresAt: new Map(),
      modules: new Modules(),
    };
    assembly.modules.open(this.modules, assembly);

    return assembly;
  }

  private async install(assembly: Assembly): Promise<void> {
    const { container, fronds, remotes, dispatch, emissions, membership, relations, relationChecks, state } = assembly;

    remotes?.serve(container, dispatch, state);
    for (const frond of fronds) await this.installFrond(frond, assembly);

    this.findings.push(...relations.unguarded(relationChecks), ...relations.unpaired(fronds.flatMap((frond) => frond.entities)));
    this.findings.settle();
    this.findings.push(...this.unboundPorts(assembly));

    emissions.register((facade) => membership.facadeFor(addressOf(facade)));
    this.findings.settle();
    this.markLineCarriers(emissions);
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
  private async raise(app: App, { container, fronds, remotes, dispatch, emissions, membership, relations }: Assembly): Promise<void> {
    const { options } = this;
    container.registerValue('Releasing', relations);
    dispatch.serveSystem('discover', ({ address, invocation }) =>
      AppCard.write(app, address.surface, invocation.fromAnotherProcess ? 'process' : 'page'));
    new RelationReadings(relations, (entity) => membership.storageFor(entity)).serve(app.serveRpc);

    await this.lifecycle.up(app);
    const checks = new ScopeChecks(container, fronds, remotes, resolveConventions(options.conventions));
    BootError.refuse(checks.unanswered());
    BootError.refuse(checks.cycles());
    new ServedProtocols(options.protocols).build(app);
    this.stopAnnouncing = this.announceLines(emissions);
  }

  /** The app its caller holds: plain functions, which may be taken off it one by one. */
  private createApp({ container, fronds, dispatch, emissions, membership, remotes, plugged, doorMiddlewaresAt, keeping }: Assembly): App {
    const { options, lifecycle } = this;
    const release = () => this.release();
    const cycle: DoorCycle = {
      enterRequest: (entered, fn) => request.within(entered, fn),
      lifecycle: dispatch.lifecycle,
      middlewaresAt: (address) => doorMiddlewaresAt.get(address) ?? [],
      keeping,
    };

    return {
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
      listensTo: () => emissions.listensTo(),
      listens: async (address, op) => {
        const read = membership.operationsFor(address)?.get(op);
        if (read) return listens(read);
        const route = await remotes?.router.route(address).catch(() => undefined);

        return route?.listening.has(op) ?? false;
      },
      deliver: (fact, payload) => emissions.deliver(fact, payload),
      extensionPoints: () => [
        ...this.registries(),
        ...plugged,
        { point: 'extension', by: 'name', answers: lifecycle.names() },
      ],
      dispose: release,
      [Symbol.asyncDispose]: release,
      drain: (timeoutMs) => dispatch.inFlight.drain(timeoutMs),
      inFlight: () => dispatch.inFlight.count,
      serveRpc: (name, answer) => dispatch.serveRpc(name, answer),
      targetLocks: lifecycle.targetLocks(),
      extensions: () => lifecycle.names(),
      observe: (observer) => dispatch.lifecycle.add(observer),
      answer: (door, received) => answerAt(door, received, cycle),
      use: (...args: [AppMiddleware] | [string, AppMiddleware]) => (args.length === 1
        ? dispatch.use(args[0])
        : dispatch.use(args[1], args[0])),
    };
  }

  /** By label: the order they were created in is the order of the imports. */
  private registries(): Plugged[] {
    return Registry.every()
      .map(({ label, names }): Plugged => ({ point: label, by: 'name', answers: names }))
      .sort((one, other) => one.point.localeCompare(other.point));
  }

  private async release(): Promise<void> {
    const { app } = this;
    this.stopAnnouncing?.();
    this.lineBuffer.drop();

    await closeAll([
      ...(app ? [() => this.lifecycle.down(app)] : []),
      () => this.container.dispose(),
      () => this.options.onDispose?.(),
    ], 'refusal(s) while releasing the app');
  }

  private async abandon(cause: unknown): Promise<never> {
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

  /** Each entity's table, every view of it together. */
  private tables(fronds: Fronds): Map<string, SchemaView> {
    const { tables, contradictions } = tablesOf(fronds);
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

  /** What carries a log line writes none, or carrying one would announce the next. */
  private markLineCarriers(emissions: Emissions): void {
    for (const facade of emissions.facadesFor(LOG_LINE)) {
      CARRIES_LINE.add(addressOf(facade));
      CARRIES_LINE.add(facade);
    }
  }

  /** Hands the lines to whoever listens to them, those of the boot first. */
  private announceLines(emissions: Emissions): (() => void) | undefined {
    if (!emissions.listensTo().includes(LOG_LINE)) {
      this.lineBuffer.drop();

      return undefined;
    }

    const emit = this.container.resolve<Emit<LogLine>>(Key.emit(LogLine.name));

    return this.lineBuffer.to(({ at, ...line }) => void emit({ ...line, at: new Date(at) }));
  }

  /** A frond may be called `constructor`: a table without a prototype answers for its own names alone. */
  private withoutPrototype(remotes: Readonly<Record<string, string>>): Record<string, string> {
    return Object.assign(Object.create(null) as Record<string, string>, remotes);
  }
}
