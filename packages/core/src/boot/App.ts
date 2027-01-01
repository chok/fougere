import type { Container } from '@fougere/container';
import type { Registry } from '@fougere/registry';
import type { SchemaView } from '@fougere/schema';
import type { Fronds } from '../descriptor/Fronds.js';
import type { DispatchObserver } from '../dispatch/DispatchObserver.js';
import type { DispatchPort } from '../dispatch/DispatchPort.js';
import { answerAt, type Door, type DoorCycle } from '../entry/door.js';
import type { ProtocolConfig } from '../extension/Protocol.js';
import type { TargetLocks } from '../extension/TargetLock.js';
import type { Mount } from '../Mount.js';
import type { EffectiveOperation } from '../operation/EffectiveOperation.js';
import { request } from '../slots.js';
import type { Storage } from '../storage/Storage.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import type { Call } from '../wire/Call.js';
import { listens } from '../wire/Emit.js';
import type { Plugged } from '../wire/Plugged.js';
import type { RpcAnswer } from '../wire/RpcAnswer.js';
import type { AppLifecycle } from './AppLifecycle.js';
import type { Assembly } from './Assembly.js';

/** What `createApp()` hands over: the fronds of a project, started. */
export class App implements DispatchPort {
  /** What this process is called beside the others. */
  readonly name: string;
  /** Root container with builtins + frond scopes. */
  readonly container: Container;
  /** Discovered fronds metadata. */
  readonly fronds: Fronds;
  /** The protocols this app serves, from `fougere.config.ts`. */
  readonly protocols: ProtocolConfig;
  /** Where a call goes, as the config declared it — frond name to address. */
  readonly remotes: Readonly<Record<string, string>>;
  /** Process-only dispatch capability used by incoming transports. */
  readonly local: DispatchPort;
  /** What its extensions answer under a path of their own, beside its protocols. */
  readonly mounts: readonly Mount[];
  /** What arbitrates a `ref()` across two sources, absent when no extension brings it. */
  readonly targetLocks?: TargetLocks;

  private readonly doorCycle: DoorCycle;

  constructor(
    private readonly assembly: Assembly,
    private readonly lifecycle: AppLifecycle,
    private readonly registries: readonly Registry<unknown>[],
    private readonly release: () => Promise<void>,
  ) {
    const {
      options,
      container,
      fronds,
      dispatch,
      targetLocks,
      doorMiddlewaresAt,
      modules,
    } = assembly;

    this.name = options.name ?? 'app';
    this.container = container;
    this.fronds = fronds;
    this.protocols = options.protocols ?? {};
    this.remotes = Object.freeze(
      options.remotes ?? (Object.create(null) as Record<string, string>),
    );
    this.local = dispatch.localDispatcher;
    this.mounts = lifecycle.mounts();
    this.targetLocks = targetLocks;
    this.doorCycle = {
      enterRequest: (entered, fn) => request.within(entered, fn),
      lifecycle: dispatch.lifecycle,
      middlewaresAt: (address) => doorMiddlewaresAt.get(address) ?? [],
      keeping: modules.atDoor(),
    };
  }

  dispatch(call: Call): Promise<unknown> {
    return this.assembly.dispatch.dispatcher.dispatch(call);
  }

  /** Resolve from root container (shortcut). */
  resolve<T>(name: string): T {
    return this.assembly.membership.resolve<T>(name);
  }

  /** An entity's schema: its class when hosted here, else rebuilt from the remote's card. */
  schemaFor(entity: string): Promise<SchemaView> {
    return this.assembly.membership.schemaFor(entity);
  }

  /** The facade a name exposes to one audience, or `undefined` when it exposes none. */
  facadeFor(address: string, surface?: string): Record<string, Function> | undefined {
    return this.assembly.membership.facadeFor(address, surface);
  }

  /** The resolved contracts served beside a facade. */
  operationsFor(
    address: string,
    surface?: string,
  ): Map<string, EffectiveOperation> | undefined {
    return this.assembly.membership.operationsFor(address, surface);
  }

  /** The storage an entity is backed by, through its owning frond's scope. */
  storageFor<T = Record<string, unknown>>(entity: string): Storage<T> | undefined {
    return this.assembly.membership.storageFor(entity) as Storage<T> | undefined;
  }

  /** The presenter of an entity, resolved through its owning frond's scope. */
  presenterFor(entity: string): unknown | undefined {
    return this.assembly.membership.presenterFor(entity);
  }

  /** The events this app has a listener for — what a carrier must subscribe to on its behalf. */
  listensTo(): string[] {
    return this.assembly.modules.events()?.listensTo() ?? [];
  }

  /** Hand an event that came from OUTSIDE to the listeners in this process — and stop there. */
  async deliver(event: string, payload: unknown): Promise<void> {
    const events = this.assembly.modules.events();
    if (!events)
      throw new Error(`Nothing in this app takes events, so ${event} was not delivered.`);

    await events.deliver(event, payload);
  }

  /** Whether an announcement calls this op. */
  async listens(address: string, op: string, surface?: string): Promise<boolean> {
    const operation = this.operationsFor(address, surface)?.get(op);
    if (operation) return listens(operation);

    const router = this.assembly.remotes?.router;
    const route = await router
      ?.onSurface(surface)
      .then((one) => one.route(address))
      .catch(() => undefined);

    return route?.listening.has(op) ?? false;
  }

  /** What answers each extension point in this app — registries by name, ports, seams, middlewares and steps by type. */
  extensionPoints(): readonly Plugged[] {
    const byName = this.registries
      .map(({ label, names }): Plugged => ({ point: label, by: 'name', answers: names }))
      .sort((one, other) => one.point.localeCompare(other.point));

    return [
      ...byName,
      ...this.assembly.plugged,
      { point: 'extension', by: 'name', answers: this.extensions() },
    ];
  }

  /** The extensions this app took on, in the order it will release them. */
  extensions(): string[] {
    return this.lifecycle.names();
  }

  /** Declare one `rpc` op — what the app says about ITSELF, beside the card. */
  serveRpc(operationName: string, answer: RpcAnswer): void {
    this.assembly.dispatch.serveRpc(operationName, answer);
  }

  /** Watch every dispatch transition, and every request at a door; the returned function unsubscribes. */
  observe(observer: DispatchObserver): () => void {
    return this.assembly.dispatch.lifecycle.add(observer);
  }

  /** Run one request through a door — the cycle every way in shares, whichever package brought it. */
  answer<Received, Decoded, Answer>(
    door: Door<Received, Decoded, Answer>,
    received: Received,
  ): Promise<Answer> {
    return answerAt(door, received, this.doorCycle);
  }

  /**
   * Run every call within what `context` opens, a trace for one, which each middleware then finds whatever the order of the extensions.
   * Ex: `app.within((call, next) => slot.within(value, next))`.
   */
  within(context: AppMiddleware): void {
    this.assembly.dispatch.within(context);
  }

  /** Register a global app middleware (runs on every operation). */
  use(middleware: AppMiddleware): void;
  /** Register an app middleware scoped to one address. */
  use(address: string, middleware: AppMiddleware): void;
  use(...args: [AppMiddleware] | [string, AppMiddleware]): void {
    if (args.length === 1) this.assembly.dispatch.use(args[0]);
    else this.assembly.dispatch.use(args[1], args[0]);
  }

  /** How many calls are running right now — one count for all three facades and the wire. */
  inFlight(): number {
    return this.assembly.dispatch.inFlight.count;
  }

  /** Stop taking calls, and resolve once the running ones are done. */
  drain(timeoutMs?: number): Promise<void> {
    return this.assembly.dispatch.inFlight.drain(timeoutMs);
  }

  /** Releases the extensions, the container, then what the host handed in. */
  dispose(): Promise<void> {
    return this.release();
  }

  /** The same disposal, spelled so the language does it: `await using app = await createApp(…)`. */
  [Symbol.asyncDispose](): Promise<void> {
    return this.dispose();
  }
}
