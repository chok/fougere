/** Something the step asks and the DDL will not do, naming why and what fixes it. */
export interface Refusal {
  entity: string;
  field: string;
  reason: string;
}

/** Why a field cannot become unique, and what to do first. */
export const sharedValue = (value: string, rows: number): string =>
  `unique, and ${rows} rows hold '${value}'. Keep one of them, or change the others, then migrate again.`;

/** Why a text cannot be in an index here. */
export const textTooLong = (length: number, rows: number): string =>
  `in an index, where a text holds ${length} characters at most here, and ${rows} ${rows === 1 ? 'row holds' : 'rows hold'} a longer one. Shorten ${rows === 1 ? 'it' : 'them'}, then migrate again.`;

/** Why a required column cannot be added, and what to write instead. */
export const requiredWithoutValue = (rows?: number): string =>
  `required, and ${rows === undefined ? 'rows may already be' : `${rows} ${rows === 1 ? 'row is' : 'rows are'} already`} there with nothing to put in it. `
  + "Say what they get, text({ default: '…' }), or let it be absent, optional(text()).";
