import { Key } from '../../wire/Key.js';
import { LOG_LINE } from '../../builtin/LogLine.js';
import type { Logger } from '../../builtin/Logger.js';
import { Listener } from './Listener.js';
import type { RemoteListeners } from '../../wire/RemoteListeners.js';

/** Who listens to each event: the operations taking an `Event<T>`, here and in the other processes. */
export class EventListeners {
  private readonly byEvent = new Map<string, Listener[]>();

  constructor(
    private readonly log: Logger,
    private readonly remote?: RemoteListeners,
  ) {}

  add(event: string, listener: Listener): void {
    this.byEvent.set(event, [...this.local(event), listener]);
  }

  events(): string[] {
    return [...this.byEvent.keys()];
  }

  /** Those this process knows by their code. */
  local(event: string): readonly Listener[] {
    return this.byEvent.get(event) ?? [];
  }

  /** Those of the other processes, `needsAll` refusing when one could not be asked. A log line never crosses: delivering it is a call, and a call writes lines. */
  async remoteListeners(event: string, needsAll: boolean): Promise<Listener[]> {
    if (!this.remote || event === LOG_LINE) return [];

    const { listeners, unreachable } = await this.remote.listenersOf(event);
    if (unreachable.length > 0) this.sayUnreachable(event, unreachable, needsAll);

    return listeners
      .map(({ address, op }) => new Listener(Key.facade(address), op))
      .filter((listener) => !this.local(event).some((one) => one.isSame(listener)));
  }

  private sayUnreachable(
    event: string,
    processes: readonly string[],
    needsAll: boolean,
  ): void {
    const unknown = `${event}: ${processes.join(', ')} did not answer`;
    if (needsAll)
      throw new Error(
        `${unknown}, so its subscribers could not be asked. Emit<${event}, …> needs every answer.`,
      );

    this.log.warn(`${unknown}, so its subscribers did not receive the event.`);
  }
}
