import type { Findings } from '../../Findings.js';
import { Key } from '../../wire/Key.js';
import { ambient, refuseInTransaction } from '../../slots.js';
import type { Container } from '@fougere/container';
import type { SchemaView } from '@fougere/schema';
import type { Logger } from '../../builtin/Logger.js';
import type { Fronds } from '../../descriptor/Fronds.js';
import { addressOf } from '../../wire/Facade.js';
import type { OperationsMap } from '../../wire/OperationsMap.js';
import { Announcement, type FacadeCalls } from './Announcement.js';
import { FactListeners } from './FactListeners.js';
import { FactPipes } from './FactPipes.js';
import { Listener } from './Listener.js';
import type { RemoteListeners } from '../../wire/RemoteListeners.js';

/** Carries an announced fact out of this process, and brings no answer back. */
type Carrier = (fact: string, payload: unknown) => void | Promise<void>;

interface EmissionsOptions {
  fronds: Fronds;
  container: Container;
  /** Every entity, by name: a fact is filled and judged by its own. */
  shapes: ReadonlyMap<string, SchemaView>;
  log: Logger;
  findings: Findings;
  carrier?: Carrier;
  remote?: RemoteListeners;
}

/** What `Emit<T>` hands a class: the one call that names a subject instead of a recipient. */
export class Emissions {
  private readonly listeners: FactListeners;

  private readonly pipes: FactPipes;

  /** The file declaring the handler behind a facade, which a refusal names. */
  private readonly files: ReadonlyMap<string, string>;

  private calls: FacadeCalls = () => undefined;

  constructor(private readonly options: EmissionsOptions) {
    const { fronds, log, findings, remote } = options;

    this.files = new Map(fronds.flatMap((frond) =>
      frond.handlers.map((handler) => [Key.facade(addressOf(handler.name)), handler.filePath] as const)));
    this.listeners = new FactListeners(log, remote);
    this.pipes = new FactPipes(fronds, (facade) => this.files.get(facade) ?? '', findings);
  }

  /** Notes which facts the operations of a facade take, read off their bindings. */
  note(contracts: OperationsMap, facade: string): void {
    for (const [op, { binding = [] }] of contracts) {
      for (const { source } of binding) {
        if (source.kind === 'pipe') this.pipes.add(source.factName, new Listener(facade, op));
        if (source.kind === 'fact') this.listeners.add(source.factName, new Listener(facade, op));
      }
    }
  }

  /** The facts this process has a listener for — what a carrier subscribes to on its behalf. */
  listensTo(): string[] {
    return this.listeners.facts();
  }

  /** The facades that accept one fact — the addresses a middleware must leave alone. */
  facadesFor(fact: string): string[] {
    return this.listeners.here(fact).map(({ facade }) => facade);
  }

  /** Registers what each `Emit<T>` and each `Emit<T, A>` is handed, once every frond has noted what it takes. */
  register(calls: FacadeCalls): void {
    const { fronds, container } = this.options;
    const announced = fronds.flatMap((frond) => frond.announcedFacts());

    this.calls = calls;
    this.pipes.order();
    for (const fact of new Set([...announced, ...this.listeners.facts()])) {
      container.registerValue(Key.emit(fact), (raw: unknown) => this.announce(fact, raw));
    }
    this.registerAwaited();

    if (ambient.degraded && this.listeners.facts().length > 0) {
      this.options.findings.push({
        severity: 'warning',
        code: 'async-context-missing',
        subject: 'Fact',
        message: 'This runtime has no async context, so a fact that triggers itself in a loop is not detected. '
          + 'On a Worker, add "nodejs_compat" to compatibility_flags.',
      });
    }
  }

  /** Hands a fact that came from outside to the listeners of this process, and waits for them. */
  async deliver(fact: string, payload: unknown): Promise<void> {
    const announcement = new Announcement(fact, this.calls, this.options.log);
    announcement.hand(payload, this.listeners.here(fact));

    await announcement.answers((refused, total) =>
      `${total} listener(s) refused it (${refused}). Nothing here holds it: the carrier decides whether it comes back.`);
  }

  private registerAwaited(): void {
    const { fronds, container, carrier } = this.options;

    if (carrier) {
      for (const fact of new Set(fronds.flatMap((frond) => frond.awaitedFacts()))) this.refuseAwaitedByCarrier(fact);

      return;
    }

    for (const key of new Set(fronds.flatMap((frond) => frond.awaitKeys()))) {
      container.registerValue(key, (raw: unknown) => this.announceAndWait(new Key(key).awaitedFact()!, raw));
    }
  }

  private async announce(fact: string, raw: unknown): Promise<unknown[]> {
    const { announcement, payload } = await this.start(fact, raw);
    announcement.hand(payload, this.listeners.here(fact));
    announcement.letFinish();
    void this.handElsewhere(fact, payload);

    return [];
  }

  /** The announcer waits for nobody, a process that does not say what it listens to least of all. */
  private async handElsewhere(fact: string, payload: unknown): Promise<void> {
    try {
      const listeners = await this.listeners.elsewhere(fact, false);
      if (listeners.length === 0) return;
      const announcement = new Announcement(fact, this.calls, this.options.log);
      announcement.hand(payload, listeners);
      announcement.letFinish();
    } catch (cause) {
      this.options.log.error(`${fact} — its listeners in the other processes were not reached`, cause);
    }
  }

  private async announceAndWait(fact: string, raw: unknown): Promise<unknown[]> {
    const { announcement, payload } = await this.start(fact, raw);
    announcement.hand(payload, [...this.listeners.here(fact), ...await this.listeners.elsewhere(fact, true)]);

    return announcement.answers((refused, total) =>
      `${total} subscriber(s) did not answer (${refused}). An announcement with an answer type waits for everyone: `
      + 'a partial answer would look like a complete one.');
  }

  /** The fact as every listener receives it: filled, finished by its pipes, and sent to the carrier. */
  private async start(fact: string, raw: unknown): Promise<{ announcement: Announcement; payload: unknown }> {
    refuseInTransaction(`${fact} is announced`, 'Announce it after run() returns.');

    const announcement = new Announcement(fact, this.calls, this.options.log);
    const stamped = announcement.stamp(raw, this.options.shapes.get(fact));
    const payload = await announcement.finish(stamped, this.pipes.of(fact));
    this.carry(fact, payload);

    return { announcement, payload };
  }

  private carry(fact: string, payload: unknown): void {
    const { carrier, log } = this.options;

    void Promise.resolve(carrier?.(fact, payload)).catch((cause: unknown) => log.error(`${fact} — carrier refused it`, cause));
  }

  private refuseAwaitedByCarrier(fact: string): void {
    const { fronds, findings } = this.options;
    const announcing = fronds.flatMap((frond) => frond.handlers)
      .find((handler) => handler.deps.some((key) => new Key(key).awaitedFact() === fact));

    findings.push({
      severity: 'blocking',
      code: 'emit-await-with-carrier',
      filePath: announcing?.filePath ?? '',
      subject: fact,
      message: `Emit<${fact}, …> waits for answers, but this app sends facts through a carrier (onEmit), `
        + "which brings no answer back. Place the subscribers' fronds in `processes:`, "
        + `or use Emit<${fact}> without the second type.`,
    });
  }
}
