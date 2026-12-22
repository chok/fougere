import { InputValidator, dotted, type SchemaView } from '@fougere/schema';
import type { InvocationContext } from '../wire/InvocationContext.js';
import { ErrorCode } from '../wire/ErrorCode.js';
import { FougereError } from '../wire/FougereError.js';

/** What an operation admits as its input — the dual of `OutputView`. */
export class InputView {
  constructor(private readonly schema: SchemaView | undefined) {}

  /** The invocation with its input judged and decoded, or a refusal naming each field. */
  judge(invocation: InvocationContext): InvocationContext {
    if (!this.schema || invocation.input === undefined || invocation.input === null) return invocation;

    const validator = InputValidator.of(this.schema.getFields(), { patch: this.schema.getOpts().patch });
    const result = validator.validate(invocation.input);
    if (result.success) return { ...invocation, input: result.data };

    throw new FougereError({
      code: ErrorCode.VALIDATION_FAILED,
      message: result.errors.map((error) => `${dotted(error.path)}: ${error.message}`).join(', '),
      details: result.errors,
    });
  }
}
