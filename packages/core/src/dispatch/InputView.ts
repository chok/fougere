import { ValidationFailedError } from '@fougere/error';
import { InputValidator, dotted, type SchemaView } from '@fougere/schema';
import type { InvocationContext } from '../wire/InvocationContext.js';

/** What an operation admits as its input — the dual of `OutputView`. */
export class InputView {
  /** Whether code writes it, rather than a caller. */
  protected readonly isWrittenByCode: boolean = false;

  constructor(private readonly schema: SchemaView | undefined) {}

  /** The invocation with its input judged and decoded, or a refusal naming each field. */
  judge(invocation: InvocationContext): InvocationContext {
    if (!this.schema || invocation.input === undefined || invocation.input === null)
      return invocation;

    const validator = new InputValidator(this.schema.getFields(), {
      patch: this.schema.getOpts().patch,
      byServer: this.isWrittenByCode,
    });
    const result = validator.validate(invocation.input);
    if (result.success) return { ...invocation, input: result.data };

    throw new ValidationFailedError(
      result.errors.map((error) => `${dotted(error.path)}: ${error.message}`).join(', '),
      { details: { errors: result.errors } },
    );
  }
}
