import { FougereError } from '@fougere/error';

/** A declaration that does not hold, said to whoever wrote it. */
export class SchemaError extends FougereError {
  static override readonly code = 'SCHEMA_REFUSED';

  constructor(message: string, options?: { received: unknown }) {
    super(options ? `${message} — got ${SchemaError.inspect(options.received)}` : message);
  }

  static inspect(value: unknown): string {
    return JSON.stringify(value) ?? typeof value;
  }
}
