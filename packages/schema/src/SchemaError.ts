import { FougereError } from '@fougere/error';

/** An entity or a field is declared wrong. */
export class SchemaError extends FougereError {
  static override readonly code = 'SCHEMA_REFUSED';

  constructor(message: string, options?: { received: unknown }) {
    super(
      options ? `${message} — got ${SchemaError.inspect(options.received)}` : message,
    );
  }

  static inspect(value: unknown): string {
    return JSON.stringify(value) ?? typeof value;
  }
}
