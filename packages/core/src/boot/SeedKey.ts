import { Lifecycle, Role, UUID_GENERATORS, type SchemaView } from '@fougere/schema';

/** The key a seeded row is given when its file states none: its place in the file, the same in every process. */
export class SeedKey {
  private readonly name: string | undefined;

  private readonly generator: string | undefined;

  constructor(
    private readonly entity: string,
    schema: SchemaView | undefined,
  ) {
    const keys = Object.entries(schema?.getFields() ?? {}).filter(
      ([, field]) => new Role(field).primary,
    );
    if (keys.length !== 1) return;

    const [name, field] = keys[0]!;
    this.name = name;
    this.generator = new Lifecycle(field).create?.generate;
  }

  /** The row with its key; a generator of the project's own keeps writing its own. */
  on(row: Record<string, unknown>, place: number): Record<string, unknown> {
    if (this.name === undefined || row[this.name] !== undefined) return row;
    const key = this.charAt(place);

    return key === undefined ? row : { ...row, [this.name]: key };
  }

  private charAt(place: number): string | undefined {
    if (this.generator === undefined) return undefined;
    if (UUID_GENERATORS.has(this.generator)) return this.uuid(place);

    return this.generator === 'cuid2' ? this.cuid(place) : undefined;
  }

  /** Ex: `00000000-0001-7000-8000-000061757468`, the place then the entity's name. */
  private uuid(place: number): string {
    const rank = place.toString(16).padStart(12, '0');
    const bytes = [...new TextEncoder().encode(this.entity)].slice(0, 6);
    const name = bytes
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
      .padStart(12, '0');

    return `${rank.slice(0, 8)}-${rank.slice(8)}-7000-8000-${name}`;
  }

  private cuid(place: number): string {
    const name = this.entity
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 15);

    return `s${place.toString(36).padStart(8, '0')}${name.padEnd(15, '0')}`;
  }
}
