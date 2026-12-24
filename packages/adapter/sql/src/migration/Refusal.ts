/** Something the step asks and the DDL will not do, naming why and what fixes it. */
export interface Refusal {
  entity: string;
  field: string;
  reason: string;
}

/** Why a required column cannot be added, and what to write instead. */
export const requiredWithoutValue = (rows?: number): string =>
  `required, and ${rows === undefined ? 'rows may already be' : `${rows} ${rows === 1 ? 'row is' : 'rows are'} already`} there with nothing to put in it. `
  + "Say what they get, text({ default: '…' }), or let it be absent, optional(text()).";
