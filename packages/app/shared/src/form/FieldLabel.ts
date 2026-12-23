/** The words a field is shown under: an i18n key, and what to print when no message fills it. */
export class FieldLabel {
  readonly labelKey: string;
  readonly label: string;

  constructor(entityKey: string, name: string) {
    this.labelKey = `${entityKey}.${name}`;
    this.label = name.charAt(0).toUpperCase() + name.slice(1);
  }
}
