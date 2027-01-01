/** The words a field is shown under: an i18n key, and what to print when no message fills it. */
export class FieldLabel {
  readonly labelKey: string;
  readonly label: string;

  /** Ex: `deliverAt` is `Deliver at`. */
  static words(name: string): string {
    const words = name
      .replace(
        /([a-z0-9])([A-Z])/g,
        (_, end: string, start: string) => `${end} ${start.toLowerCase()}`,
      )
      .replace(/[-_]+/g, ' ');

    return words.charAt(0).toUpperCase() + words.slice(1);
  }

  constructor(entityKey: string, name: string) {
    this.labelKey = `${entityKey}.${name}`;
    this.label = FieldLabel.words(name);
  }
}
