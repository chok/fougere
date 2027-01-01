import { BootError } from '../BootError.js';
import { ConfigEntry } from '../ConfigEntry.js';
import type { Fronds } from '../descriptor/Fronds.js';
import { Protocols, type ProtocolConfig } from '../extension/Protocol.js';
import type { Reason } from '../Reason.js';
import type { App } from './App.js';

/** The protocols `protocols:` names, each judged by the adapter that answers it. */
export class ServedProtocols {
  constructor(private readonly config: ProtocolConfig = {}) {}

  /** Judges what is said to each, before anything is built. */
  judge(fronds: Fronds): ProtocolConfig {
    for (const [name, options] of Object.entries(this.config)) {
      const entry = new ConfigEntry(`protocols.${name}`);
      const type = entry.named(Protocols, name);
      entry.judge(options, type.format);

      this.refuse(
        (type.refusals?.(options, fronds) ?? []).map((message) => ({
          code: 'protocol-refused',
          subject: `protocols.${name}`,
          message,
        })),
      );
    }

    return this.config;
  }

  /** Has each build what it serves of the app, so what it cannot serve refuses the boot. */
  build(app: App): void {
    this.refuse(
      Object.entries(this.config).flatMap(
        ([name, options]) => Protocols.resolve(name).built?.(app, options) ?? [],
      ),
    );
  }

  private refuse(reasons: readonly Reason[]): void {
    if (reasons.length > 0) throw new BootError(reasons);
  }
}
