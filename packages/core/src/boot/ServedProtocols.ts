import { dotted, JsonSchemaValidator, SchemaError, type JsonSchema } from '@fougere/schema';
import type { Fronds } from '../descriptor/Fronds.js';
import { Protocols, type ProtocolConfig } from '../extension/Protocol.js';
import type { App } from './App.js';

/** The protocols `protocols:` names, each judged by the adapter that answers it. */
export class ServedProtocols {
  constructor(private readonly config: ProtocolConfig = {}) {}

  /** Judges what is said to each, before anything is built. */
  judge(fronds: Fronds): ProtocolConfig {
    for (const [name, options] of Object.entries(this.config)) {
      const type = Protocols.resolve(name, `protocols.${name}`);
      const refusal = JsonSchemaValidator.of(type.format.schema as JsonSchema).refusalOf(options, [`protocols.${name}`]);
      if (refusal) throw new SchemaError(`${dotted(refusal.path)}: ${refusal.message}`);

      this.refuse(this.named(name, type.refusals?.(options, fronds)));
    }

    return this.config;
  }

  /** Has each build what it serves of the app, so what it cannot serve refuses the boot. */
  build(app: App): void {
    this.refuse(Object.entries(this.config).flatMap(([name, options]) =>
      this.named(name, Protocols.resolve(name, `protocols.${name}`).built?.(app, options))));
  }

  private named(name: string, refusals: readonly string[] = []): string[] {
    return refusals.map((refusal) => `protocols.${name}: ${refusal}`);
  }

  private refuse(refusals: readonly string[]): void {
    if (refusals.length > 0) throw new SchemaError(refusals.join('\n'));
  }
}
