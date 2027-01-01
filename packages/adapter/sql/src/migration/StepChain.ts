import type { Change, SetDiff } from '@fougere/schema';

type Renamed = Extract<Change, { kind: 'renamed' }>;

/** Several versions read as one step, each field followed through its renames. */
export class StepChain {
  constructor(private readonly steps: readonly SetDiff[]) {}

  collapse(): SetDiff {
    const entities: SetDiff['entities'] = {};
    for (const [entity, { changes, ambiguous }] of this.steps.flatMap((step) =>
      Object.entries(step.entities),
    )) {
      const entry = (entities[entity] ??= { changes: [], ambiguous: [] });
      entry.ambiguous.push(...ambiguous);
      for (const change of changes) this.follow(entry.changes, change);
    }

    return {
      entities,
      entitiesAdded: [...new Set(this.steps.flatMap((step) => step.entitiesAdded))],
      entitiesRemoved: [...new Set(this.steps.flatMap((step) => step.entitiesRemoved))],
    };
  }

  /** Adds a change to those before it, under the name its field had at the first version. */
  private follow(earlier: Change[], change: Change): void {
    const field = change.kind === 'renamed' ? change.from : change.field;
    const index = earlier.findIndex((one) => one.kind === 'renamed' && one.to === field);
    if (index === -1) {
      earlier.push(change);

      return;
    }

    const rename = earlier[index] as Renamed;
    if (change.kind !== 'renamed') {
      if (change.kind === 'removed') earlier.splice(index, 1);
      earlier.push({ ...change, field: rename.from });
    } else if (rename.from === change.to) earlier.splice(index, 1);
    else earlier[index] = { ...rename, to: change.to };
  }
}
