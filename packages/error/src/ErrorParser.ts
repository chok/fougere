import { FougereError, type ErrorDescriptor } from './FougereError.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';
import { PublicError } from './PublicError.js';
import * as publicErrors from './public/index.js';

/** Reads the JSON an error was sent as, the dual of `toJSON`: `{ code: 'SOLD_OUT', kind: 'CONFLICT' }` is a `ConflictError` again. */
export class ErrorParser {
  private static readonly publicErrors: readonly (typeof PublicError)[] = Object.values(publicErrors);

  private static readonly byKind = new Map<string, typeof PublicError>(ErrorParser.publicErrors.map((one) => [one.kind, one]));

  private readonly sent: Partial<Record<keyof ErrorDescriptor, unknown>>;

  private constructor(json: unknown) {
    this.sent = typeof json === 'object' && json !== null ? json : {};
  }

  static parse(json: unknown): FougereError {
    return new ErrorParser(json).toError();
  }

  private toError(): FougereError {
    const code = this.text('code');
    const kind = this.text('kind');
    const known = ErrorParser.byKind.get(kind ?? code ?? '');
    if (!known && kind === undefined) return this.unknownError(code);

    const error = new (known ?? PublicError)(this.message, this.options);
    if (code !== undefined) Object.defineProperty(error, 'code', { value: code, enumerable: true });

    return error;
  }

  private unknownError(code: string | undefined): FougereError {
    const { options } = this;
    if (code === 'INTERNAL_ERROR') return new FougereError(this.message, options);

    return new FougereError(this.message, { ...options, details: { originalCode: code, details: options.details } });
  }

  private get message(): string {
    return this.text('message') ?? 'Unknown error';
  }

  private get options(): FougereErrorOptions {
    return { address: this.text('address'), operation: this.text('operation'), details: this.sent.details, id: this.text('id') };
  }

  private text(name: keyof ErrorDescriptor): string | undefined {
    const value = this.sent[name];

    return typeof value === 'string' ? value : undefined;
  }
}
