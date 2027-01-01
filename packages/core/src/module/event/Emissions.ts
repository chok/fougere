import type { Findings } from '../../Findings.js';
import { Key } from '../../wire/Key.js';
import { ambient, refuseInTransaction } from '../../slots.js';
import type { Container } from '@fougere/container';
import type { SchemaView } from '@fougere/schema';
import type { Logger } from '../../builtin/Logger.js';
import type { Fronds } from '../../descriptor/Fronds.js';
import type { OperationsMap } from '../../wire/OperationsMap.js';
import { Announcement, type FacadeCalls } from './Announcement.js';
import { EventListeners } from './EventListeners.js';
import { Listener } from './Listener.js';
import type { RemoteListeners } from '../../wire/RemoteListeners.js';

/** Carries an announced event out of this process, and brings no answer back. */
type Carrier = (event: string, payload: unknown) => void | Promise<void>;

interface EmissionsOptions {
  fronds: Fronds;
  container: Container;
  /** Every entity, by name: an event is filled and judged by its own. */
  shapes: ReadonlyMap<string, SchemaView>;
  log: Logger;
  findings: Findings;
  carrier?: Carrier;
  remote?: RemoteListeners;
}

/** What `Emit<T>` hands a class: the one call that names a subject instead of a recipient. */
export class Emissions {
  private readonly listeners: EventListeners;

  private calls: FacadeCalls = () => undefined;

  constructor(private readonly options: EmissionsOptions) {
    this.listeners = new EventListeners(options.log, options.remote);
  }

  /** Notes which events the operations of a facade take, read off their bindings. */
  note(contracts: OperationsMap, facade: string): void {
    for (const [op, { binding = [] }] of contracts) {
      for (const { source } of binding) {
        if (source.kind === 'event')
          this.listeners.add(source.eventName, new Listener(facade, op));
      }
    }
  }

  /** The events this process has a listener for — what a carrier subscribes to on its behalf. */
  listensTo(): string[] {
    return this.listeners.events();
  }

  /** The facades that accept one event — the addresses a middleware must leave alone. */
  facadesFor(event: string): string[] {
    return this.listeners.local(event).map(({ facade }) => facade);
  }

  /** Registers what each `Emit<T>` and each `Emit<T, A>` is handed, once every frond has noted what it takes. */
  register(calls: FacadeCalls): void {
    const { fronds, container } = this.options;
    const announced = fronds.flatMap((frond) => frond.announcedEvents());

    this.calls = calls;
    for (const event of new Set([...announced, ...this.listeners.events()])) {
      container.registerValue(Key.emit(event), (raw: unknown) =>
        this.announce(event, raw),
      );
    }
    this.registerAwaited();

    if (ambient.degraded && this.listeners.events().length > 0) {
      this.options.findings.push({
        severity: 'warning',
        code: 'async-context-missing',
        subject: 'Event',
        message:
          'This runtime has no async context, so an event that triggers itself in a loop is not detected. ' +
          'On a Worker, add "nodejs_compat" to compatibility_flags.',
      });
    }
  }

  /** Hands an event that came from outside to the listeners of this process, and waits for them. */
  async deliver(event: string, payload: unknown): Promise<void> {
    const announcement = new Announcement(event, this.calls, this.options.log);
    announcement.deliver(payload, this.listeners.local(event));

    await announcement.answers(
      (refused, total) =>
        `${total} listener(s) refused it (${refused}). Nothing here holds it: the carrier decides whether it comes back.`,
    );
  }

  private registerAwaited(): void {
    const { fronds, container, carrier } = this.options;

    if (carrier) {
      for (const event of new Set(fronds.flatMap((frond) => frond.awaitedEvents())))
        this.refuseAwaitedByCarrier(event);

      return;
    }

    for (const key of new Set(fronds.flatMap((frond) => frond.awaitKeys()))) {
      container.registerValue(key, (raw: unknown) =>
        this.announceAndWait(new Key(key).awaitedEvent()!, raw),
      );
    }
  }

  private async announce(event: string, raw: unknown): Promise<unknown[]> {
    const { announcement, payload } = this.start(event, raw);
    announcement.deliver(payload, this.listeners.local(event));
    announcement.letFinish();
    void this.notifyRemote(event, payload);

    return [];
  }

  /** The announcer waits for nobody, a process that does not say what it listens to least of all. */
  private async notifyRemote(event: string, payload: unknown): Promise<void> {
    try {
      const listeners = await this.listeners.remoteListeners(event, false);
      if (listeners.length === 0) return;
      const announcement = new Announcement(event, this.calls, this.options.log);
      announcement.deliver(payload, listeners);
      announcement.letFinish();
    } catch (cause) {
      this.options.log.error(
        `${event} — its listeners in the other processes were not reached`,
        cause,
      );
    }
  }

  private async announceAndWait(event: string, raw: unknown): Promise<unknown[]> {
    const { announcement, payload } = this.start(event, raw);
    announcement.deliver(payload, [
      ...this.listeners.local(event),
      ...(await this.listeners.remoteListeners(event, true)),
    ]);

    return announcement.answers(
      (refused, total) =>
        `${total} subscriber(s) did not answer (${refused}). An announcement with an answer type waits for everyone: ` +
        'a partial answer would look like a complete one.',
    );
  }

  /** The event as every listener receives it: filled, and sent to the carrier. */
  private start(
    event: string,
    raw: unknown,
  ): { announcement: Announcement; payload: unknown } {
    refuseInTransaction(`${event} is announced`, 'Announce it after run() returns.');

    const announcement = new Announcement(event, this.calls, this.options.log);
    const payload = announcement.stamp(raw, this.options.shapes.get(event));
    this.sendToCarrier(event, payload);

    return { announcement, payload };
  }

  private sendToCarrier(event: string, payload: unknown): void {
    const { carrier, log } = this.options;

    void Promise.resolve(carrier?.(event, payload)).catch((cause: unknown) =>
      log.error(`${event} — carrier refused it`, cause),
    );
  }

  private refuseAwaitedByCarrier(event: string): void {
    const { fronds, findings } = this.options;
    const announcing = fronds
      .flatMap((frond) => frond.handlers)
      .find((handler) =>
        handler.deps.some((key) => new Key(key).awaitedEvent() === event),
      );

    findings.push({
      severity: 'blocking',
      code: 'emit-await-with-carrier',
      filePath: announcing?.filePath ?? '',
      subject: event,
      message:
        `Emit<${event}, …> waits for answers, but this app sends events through a carrier (onEmit), ` +
        "which brings no answer back. Place the subscribers' fronds in `processes:`, " +
        `or use Emit<${event}> without the second type.`,
    });
  }
}
