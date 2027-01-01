import { Graph } from '@fougere/graph';
import { lowerFirst, Role, type SchemaView } from '@fougere/schema';

/** Every entity, with an edge per `ref()` from the entity naming a row to the one it names. */
export class RelationGraph extends Graph {
  constructor(entities: Iterable<readonly [string, SchemaView]>) {
    super();
    const declared = [...entities];
    for (const [name] of declared) this.add(name);
    for (const [name, entity] of declared) {
      for (const [field, value] of Object.entries(entity.getFields())) {
        const { relation } = new Role(value);
        const target = relation?.kind === 'one' ? relation.to()?.name : undefined;
        if (target) this.connect(name, lowerFirst(target), field);
      }
    }
  }
}
