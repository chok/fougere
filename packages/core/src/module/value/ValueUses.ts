import { lowerFirst, upperFirst } from '@fougere/schema';
import type { Frond } from '../../descriptor/Frond.js';
import type { Diagnostic } from '../../diagnostic.js';
import { Key } from '../../wire/Key.js';

interface Asking {
  ctor: { name: string };
  filePath: string;
}

/** How the classes of a frond ask for its entities: as rows, or as one value. */
export class ValueUses {
  constructor(
    private readonly frond: Frond,
    private readonly entities: ReadonlySet<string>,
    private readonly isValue: (entity: string) => boolean,
  ) {}

  /** An entity asked for as rows when it is a value, or the other way. */
  refusals(): Diagnostic[] {
    const { presenters, collectors, classes } = this.frond;

    return [
      ...presenters
        .filter(({ entityName }) => this.isValue(entityName))
        .map((one) => this.asRows(one, one.entityName, one.ctor.name)),
      ...collectors
        .filter(({ typeName }) => this.isValue(typeName))
        .map((one) => this.asRows(one, one.typeName, one.ctor.name)),
      ...classes.flatMap((one) =>
        one.deps.flatMap((dependency) => this.refusalsOf(one, dependency)),
      ),
    ];
  }

  private refusalsOf(asking: Asking, dependency: string): Diagnostic[] {
    const stored = [...this.entities].find(
      (name) => dependency === Key.repository(name) || dependency === Key.storage(name),
    );
    if (stored && this.isValue(stored)) return [this.asRows(asking, stored, dependency)];

    return this.isRowsAskedAsValue(dependency) ? [this.asValue(asking, dependency)] : [];
  }

  private isRowsAskedAsValue(dependency: string): boolean {
    const entity = lowerFirst(dependency);

    return (
      dependency === upperFirst(entity) &&
      this.entities.has(entity) &&
      !this.isValue(entity) &&
      !this.frond.providers.some(({ ctor }) => ctor.name === dependency)
    );
  }

  private asRows({ ctor, filePath }: Asking, entity: string, asked: string): Diagnostic {
    const name = upperFirst(entity);

    return {
      severity: 'blocking',
      code: 'value-as-rows',
      filePath,
      frond: this.frond.name,
      subject: `${ctor.name}(${asked})`,
      message:
        `${ctor.name} reaches ${name} as rows, and ${name} is held as one value. ` +
        `Ask for the value itself: constructor(private ${entity}: ${name}) {}.`,
    };
  }

  private asValue({ ctor, filePath }: Asking, entity: string): Diagnostic {
    return {
      severity: 'blocking',
      code: 'rows-as-value',
      filePath,
      frond: this.frond.name,
      subject: `${ctor.name}(${entity})`,
      message:
        `${ctor.name} asks for ${entity} as one value, and ${entity} is held as rows. ` +
        `Ask for its repository, or list '${entity}' in the values: of a source.`,
    };
  }
}
