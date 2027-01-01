import {
  BadRequestError,
  type FrondCall,
  type InvocationContext,
} from '@fougere/core/contract';

/** What a caller sent beside the name of the operation, judged before anything reads it. */
export class SentInvocation {
  private static readonly KINDS = {
    params: 'an object',
    query: 'an object',
    input: 'any value',
    args: 'a list',
    state: 'an object',
    trace: 'a text',
    identity: 'a text',
    runAt: 'a number',
  } as const satisfies Record<
    Exclude<keyof InvocationContext, 'caller' | 'fromAnotherProcess'>,
    string
  >;

  constructor(
    private readonly sent: unknown,
    private readonly call: FrondCall,
  ) {}

  /** What it holds, a member left out or `null` being absent. */
  read(): Partial<InvocationContext> {
    if (this.sent === undefined || this.sent === null) return {};
    if (!SentInvocation.isObject(this.sent))
      throw this.refusal('`params` is not an object.');

    const members = Object.entries(this.sent).filter(
      ([name, value]) => value !== undefined && (value !== null || name === 'input'),
    );
    this.refuseUnknown(
      members
        .map(([name]) => name)
        .filter((name) => !Object.hasOwn(SentInvocation.KINDS, name)),
    );
    for (const [name, value] of members) {
      const kind = SentInvocation.KINDS[name as keyof typeof SentInvocation.KINDS];
      if (!SentInvocation.isOf(kind, value))
        throw this.refusal(`\`${name}\` is not ${kind}.`);
    }

    return Object.fromEntries(members);
  }

  private refuseUnknown(names: readonly string[]): void {
    if (names.length === 0) return;

    throw this.refusal(
      `Unknown invocation member ${names.map((name) => `'${name}'`).join(', ')} — one of ${Object.keys(SentInvocation.KINDS).join(', ')}.`,
    );
  }

  private refusal(message: string): BadRequestError {
    return new BadRequestError(message, {
      address: this.call.address,
      operation: this.call.op,
    });
  }

  private static isOf(kind: string, value: unknown): boolean {
    switch (kind) {
      case 'an object':
        return SentInvocation.isObject(value);
      case 'a list':
        return Array.isArray(value);
      case 'a text':
        return typeof value === 'string';
      case 'a number':
        return typeof value === 'number';
      default:
        return true;
    }
  }

  private static isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
