/** Something the step asks and the DDL will not do, naming why and what fixes it. */
export class Refusal {
  constructor(
    readonly entity: string,
    readonly field: string,
    readonly reason: string,
  ) {}

  /** A field that cannot become unique while several rows hold one value. */
  static valueShared(
    entity: string,
    field: string,
    value: string,
    rows: number,
  ): Refusal {
    return new Refusal(
      entity,
      field,
      `unique, and ${rows} rows hold '${value}'. Keep one of them, or change the others, then migrate again.`,
    );
  }

  /** A text that cannot be in an index here. */
  static textTooLong(
    entity: string,
    field: string,
    length: number,
    rows: number,
  ): Refusal {
    const [hold, them] = rows === 1 ? ['row holds', 'it'] : ['rows hold', 'them'];

    return new Refusal(
      entity,
      field,
      `in an index, where a text holds ${length} characters at most here, and ${rows} ${hold} a longer one. Shorten ${them}, then migrate again.`,
    );
  }

  /** A required column that cannot be added, `rows` being known once a database was read. */
  static requiredWithoutValue(entity: string, field: string, rows?: number): Refusal {
    const there =
      rows === undefined
        ? 'rows may already be'
        : `${rows} ${rows === 1 ? 'row is' : 'rows are'} already`;

    return new Refusal(
      entity,
      field,
      `required, and ${there} there with nothing to put in it. ` +
        "Say what they get, text({ default: '…' }), or let it be absent, optional(text()).",
    );
  }
}
