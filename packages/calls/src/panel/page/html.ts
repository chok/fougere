/** Markup that is already safe to write in the page. */
export class Markup {
  private static readonly ESCAPES: Readonly<Record<string, string>> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };

  constructor(private readonly text: string) {}

  /** A value as the page takes it: markup as it is, nothing for what is absent, and text for the rest. */
  static escape(value: unknown): string {
    if (Array.isArray(value)) return value.map((one) => Markup.escape(one)).join('');
    if (value instanceof Markup) return value.text;

    return value === undefined || value === null || value === false
      ? ''
      : String(value).replace(/[&<>"']/g, (character) => Markup.ESCAPES[character]!);
  }

  toString(): string {
    return this.text;
  }
}

/** A piece of the page, whatever the app wrote in it being text: a name, a line and a statement are never trusted. */
export function html(parts: TemplateStringsArray, ...values: unknown[]): Markup {
  return new Markup(
    String.raw({ raw: parts }, ...values.map((value) => Markup.escape(value))),
  );
}
