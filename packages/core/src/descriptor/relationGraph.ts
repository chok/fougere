import { Graph } from '@fougere/graph';
import { lowerFirst, Role, type SchemaView } from '@fougere/schema';

/** Every entity, with an edge per `ref()` from the entity naming a row to the one it names. */
export function relationGraph(entities: Iterable<readonly [string, SchemaView]>): Graph {
  const relations = new Graph();
  const declared = [...entities];
  for (const [name] of declared) relations.add(name);

  for (const [name, entity] of declared) {
    for (const [field, value] of Object.entries(entity.getFields())) {
      const role = new Role(value);
      if (role.relation?.kind === 'one' && role.relation?.to()?.name) relations.connect(name, lowerFirst(role.relation?.to().name), field);
    }
  }

  return relations;
}
