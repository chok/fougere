import type { ErrorKind } from './ErrorCode.js';
import type { ErrorDescriptor } from './ErrorDescriptor.js';
import { FougereError } from './FougereError.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';
import { PublicError } from './PublicError.js';
import * as publicErrors from './public/index.js';

type ErrorConstructor = new (message: string, options?: FougereErrorOptions) => FougereError;

type ErrorClass = ErrorConstructor & { readonly kind: ErrorKind };

export class ErrorParser {
  private static readonly classes: readonly ErrorClass[] = [
    FougereError,
    ...Object.values(publicErrors),
  ];

  private static readonly byKind = new Map<string, ErrorClass>(
    ErrorParser.classes.map((Error) => [Error.kind, Error]),
  );

  private readonly raw: Partial<Record<keyof ErrorDescriptor, unknown>>;

  private constructor(json: object) {
    this.raw = json;
  }

  static parse(json: unknown): FougereError {
    if (typeof json !== 'object' || json === null) {
      return new FougereError('Received something that is not an error', { details: json });
    }

    return new ErrorParser(json).toError();
  }

  private toError(): FougereError {
    const code = this.text('code');
    const kind = this.text('kind');
    const known = ErrorParser.byKind.get(kind ?? code ?? '');
    if (!known && kind === undefined) return this.unknownError(code);

    const error = new (known ?? PublicError)(this.message, this.options);
    if (code !== undefined)
      Object.defineProperty(error, 'code', { value: code, enumerable: true });

    return error;
  }

  private unknownError(code: string | undefined): FougereError {
    const { options } = this;

    return new FougereError(this.message, {
      ...options,
      details: { originalCode: code, details: options.details },
    });
  }

  private get message(): string {
    return this.text('message') ?? 'Unknown error';
  }

  private get options(): FougereErrorOptions {
    return {
      address: this.text('address'),
      operation: this.text('operation'),
      details: this.raw.details,
      id: this.text('id'),
    };
  }

  private text(name: keyof ErrorDescriptor): string | undefined {
    const value = this.raw[name];

    return typeof value === 'string' ? value : undefined;
  }
}
