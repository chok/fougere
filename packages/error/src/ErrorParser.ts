import type { ErrorDescriptor } from './ErrorDescriptor.js';
import { FougereError } from './FougereError.js';
import type { FougereErrorOptions } from './FougereErrorOptions.js';
import { PublicError } from './PublicError.js';
import * as publicErrors from './public/index.js';

export class ErrorParser {
  private static readonly classes: readonly (typeof FougereError)[] = [
    FougereError,
    ...Object.values(publicErrors),
  ];

  private static readonly knownErrors = new Map<string, typeof FougereError>(
    ErrorParser.classes.map((Error) => [Error.kind, Error]),
  );

  private readonly raw: Partial<Record<keyof ErrorDescriptor, unknown>>;

  private constructor(json: object) {
    this.raw = json;
  }

  static parse(json: unknown): FougereError {
    if (typeof json !== 'object' || json === null) {
      return new FougereError('Received something that is not an error', {
        details: { received: json },
      });
    }

    const error = new ErrorParser(json).toError();
    error.stack = `${error.name}: ${error.message}`;

    return error;
  }

  private toError(): FougereError {
    if (this.code === undefined) return this.unknownError();

    const KnownError = ErrorParser.knownErrors.get(this.kind ?? this.code);
    if (KnownError) return this.create(KnownError);
    if (this.kind) return this.create(PublicError);

    return this.unknownError();
  }

  private create(errorClass: typeof FougereError): FougereError {
    const error = new errorClass(this.message, this.options);
    Object.defineProperty(error, 'code', { value: this.code, enumerable: true });

    return error;
  }

  private unknownError(): FougereError {
    const { code, options } = this;

    return new FougereError(this.message, {
      ...options,
      details: { originalCode: code, details: options.details },
    });
  }

  private get code(): string | undefined {
    return this.text('code');
  }

  private get kind(): string | undefined {
    return this.text('kind');
  }

  private get message(): string {
    return this.text('message') ?? 'Unknown error';
  }

  private get options(): FougereErrorOptions {
    return {
      address: this.text('address'),
      operation: this.text('operation'),
      details: this.details,
      trackingId: this.text('trackingId'),
    };
  }

  private get details(): Record<string, unknown> | undefined {
    const { details } = this.raw;
    if (details === undefined || details === null) return undefined;

    return typeof details === 'object' && !Array.isArray(details) ? { ...details } : { received: details };
  }

  private text(name: keyof ErrorDescriptor): string | undefined {
    const value = this.raw[name];

    return typeof value === 'string' ? value : undefined;
  }
}
