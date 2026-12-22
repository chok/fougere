import type { Findings } from '../../Findings.js';
import { Key } from '../../wire/Key.js';
import { lowerFirst, upperFirst } from '@fougere/schema';
import type { Frond } from '../../descriptor/Frond.js';
import type { Diagnostic } from '../../diagnostic.js';

interface Declared {
  ctor: { name: string };
  deps: string[];
  filePath: string;
}

/** Refuses an entity asked for as rows when it is a value, or the other way. */
export function refuseValuesAsRows(
  frond: Frond,
  valued: (entity: string) => boolean,
  entities: ReadonlySet<string>,
  findings: Findings,
): void {
  const provided = new Set(frond.providers.map((provider) => provider.ctor.name));

  for (const presenter of frond.presenters) if (valued(presenter.entityName)) findings.push(asRows(frond, presenter, presenter.entityName, presenter.ctor.name));
  for (const collector of frond.collectors) if (valued(collector.typeName)) findings.push(asRows(frond, collector, collector.typeName, collector.ctor.name));

  for (const decl of frond.classes) {
    for (const dep of decl.deps) {
      const entity = [...entities].find((name) => dep === Key.repository(name) || dep === Key.storage(name));
      if (entity && valued(entity)) findings.push(asRows(frond, decl, entity, dep));

      const asked = lowerFirst(dep);
      if (dep === upperFirst(asked) && entities.has(asked) && !valued(asked) && !provided.has(dep)) {
        findings.push({
          severity: 'blocking',
          code: 'rows-as-value',
          filePath: decl.filePath,
          frond: frond.name,
          subject: `${decl.ctor.name}(${dep})`,
          message: `${decl.ctor.name} asks for ${dep} as one value, and ${dep} is held as rows. `
            + `Ask for its repository, or list '${dep}' in the values: of a source.`,
        });
      }
    }
  }
}

function asRows(frond: Frond, decl: Declared, entity: string, asked: string): Diagnostic {
  const name = upperFirst(entity);

  return {
    severity: 'blocking',
    code: 'value-as-rows',
    filePath: decl.filePath,
    frond: frond.name,
    subject: `${decl.ctor.name}(${asked})`,
    message: `${decl.ctor.name} reaches ${name} as rows, and ${name} is held as one value. `
      + `Ask for the value itself: constructor(private ${entity}: ${name}) {}.`,
  };
}
