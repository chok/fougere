import {
  identityFromEnv,
  IdentityCardReader,
  ServiceUnavailableError,
  type IdentityCard,
} from '@fougere/core';
import type { SchemaDescriptor } from '@fougere/schema';
import { createHttpTransport } from '@fougere/transport-http/client';

type CardFrond = IdentityCard['fronds'][number];

/** What a running host says it serves, judged before any of it is written in a file. */
export class HostCard {
  private constructor(
    readonly url: string,
    private readonly card: IdentityCard,
  ) {
    for (const frond of card.fronds) this.judge(frond);
  }

  /** Asks the host at `address`, signing when this process holds a grant. */
  static async read(address: string): Promise<HostCard> {
    const url = HostCard.urlOf(address);
    const ask = createHttpTransport(url, await identityFromEnv());
    const answer = await ask(
      { address: 'rpc', op: 'discover' },
      { params: {}, query: {}, input: undefined, state: {} },
    ).catch((refusal: Error) => {
      if (!(refusal instanceof ServiceUnavailableError)) throw refusal;
      throw new Error(`Nothing answers at ${url}. Is the frond running?`);
    });

    return new HostCard(url, IdentityCardReader.read(answer, 'Remote rpc.discover'));
  }

  /** A name read off the wire becomes a path and a class, so it holds nothing else. */
  static assertName(kind: string, name: unknown): void {
    if (typeof name !== 'string' || !/^[A-Za-z_$][A-Za-z0-9_$-]*$/.test(name)) {
      throw new Error(`Invalid ${kind} name '${String(name)}' received from remote`);
    }
  }

  private static urlOf(address: string): string {
    const url = URL.parse(address);
    if (url?.protocol === 'http:' || url?.protocol === 'https:')
      return url.toString().replace(/\/$/, '');

    throw new Error(
      `'${address}' does not start with http:// or https://.${url?.host ? '' : ` Write http://${address}`}`,
    );
  }

  frond(name: string): CardFrond {
    const frond = this.card.fronds.find((one) => one.name === name);
    if (!frond)
      throw new Error(
        `Frond '${name}' not found on ${this.url}. Available: ${this.card.fronds.map((one) => one.name).join(', ')}`,
      );

    return frond;
  }

  private judge(frond: CardFrond): void {
    HostCard.assertName('frond', frond.name);
    if (frond.events !== undefined && !Array.isArray(frond.events))
      throw new Error(`Remote frond '${frond.name}' has no valid events array`);

    for (const entity of frond.entities) this.judgeEntry('entity', frond.name, entity);
    for (const facade of frond.facades) this.judgeEntry('facade', frond.name, facade);
    for (const event of frond.events ?? []) this.judgeEntry('event', frond.name, event);
  }

  private judgeEntry(
    kind: string,
    frond: string,
    entry: { name: string; schema?: unknown } | undefined,
  ): void {
    if (!entry || typeof entry !== 'object')
      throw new Error(`Remote frond '${frond}' contains an invalid ${kind} entry`);
    HostCard.assertName(kind, entry.name);
    if (entry.schema !== undefined && !this.isDescriptor(entry.schema))
      throw new Error(`Remote ${kind} '${entry.name}' has no valid schema descriptor`);
  }

  private isDescriptor(value: unknown): value is SchemaDescriptor {
    const schema = this.isObject(value) ? value : {};

    return (
      schema.type === 'object' &&
      this.isObject(schema.properties) &&
      schema['x-fougere-version'] === 1 &&
      schema['x-fougere-vendor'] === 'fougere'
    );
  }

  private isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
