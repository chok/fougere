import { validationErrorsOf } from '@fougere/core';
import type { ValidationError } from '@fougere/schema';

/** The one shape both the local validator and a facade already speak. */
export interface Verdict {
  success: boolean;
  errors?: ValidationError[];
}

/** What a facade answers, in the shape a verdict is compared in. */
export async function verdictOf(call: () => Promise<unknown>): Promise<Verdict> {
  try {
    await call();

    return { success: true };
  } catch (error) {
    const errors = validationErrorsOf(error);
    if (!errors) throw error;

    return { success: false, errors };
  }
}
