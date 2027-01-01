/**
 * A date as `<input type="datetime-local">` writes it: the day and the hour of who reads it, with no zone.
 * Ex: `2027-01-03T11:00`.
 */
export class LocalDate {
  private static readonly TEXT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

  /** The text a control shows for this value; seconds are written when there are some, so saving a row unchanged changes nothing. */
  static textOf(value: unknown): unknown {
    if (value === undefined || value === null || value === '' || LocalDate.isText(value))
      return value;
    const date = new Date(value as string | Date);
    if (Number.isNaN(date.getTime())) return value;

    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, -1);

    return local.replace(/(:00)?\.000$/, '');
  }

  static isText(value: unknown): value is string {
    return typeof value === 'string' && LocalDate.TEXT.test(value);
  }

  /** The instant a control holds, or the text itself when it names none. */
  static instantOf(text: string): string {
    const instant = new Date(text);

    return Number.isNaN(instant.getTime()) ? text : instant.toISOString();
  }
}
