import { Key } from '../../wire/Key.js';
import { LOG_LINE } from '../../builtin/LogLine.js';
import type { Logger } from '../../builtin/Logger.js';
import { Listener } from './Listener.js';
import type { RemoteListeners } from '../../wire/RemoteListeners.js';

/** Who listens to each fact: the operations taking a `Fact<T>`, here and in the other processes. */
export class FactListeners {
  private readonly byFact = new Map<string, Listener[]>();

  constructor(private readonly log: Logger, private readonly remote?: RemoteListeners) {}

  add(fact: string, listener: Listener): void {
    this.byFact.set(fact, [...this.local(fact), listener]);
  }

  facts(): string[] {
    return [...this.byFact.keys()];
  }

  /** Those this process knows by their code. */
  local(fact: string): readonly Listener[] {
    return this.byFact.get(fact) ?? [];
  }

  /** Those of the other processes, `needsAll` refusing when one could not be asked. A log line never crosses: delivering it is a call, and a call writes lines. */
  async remoteListeners(fact: string, needsAll: boolean): Promise<Listener[]> {
    if (!this.remote || fact === LOG_LINE) return [];

    const { listeners, unreachable } = await this.remote.listenersOf(fact);
    if (unreachable.length > 0) this.sayUnreachable(fact, unreachable, needsAll);

    return listeners
      .map(({ address, op }) => new Listener(Key.facade(address), op))
      .filter((listener) => !this.local(fact).some((one) => one.isSame(listener)));
  }

  private sayUnreachable(fact: string, processes: readonly string[], needsAll: boolean): void {
    const unknown = `${fact}: ${processes.join(', ')} did not answer`;
    if (needsAll) throw new Error(`${unknown}, so its subscribers could not be asked. Emit<${fact}, …> needs every answer.`);

    this.log.warn(`${unknown}, so its subscribers did not receive the fact.`);
  }
}
