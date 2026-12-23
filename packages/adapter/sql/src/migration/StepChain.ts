import type { Change, SetDiff } from '@fougere/schema';

type Renamed = Extract<Change, { kind: 'renamed' }>;

/** Several versions read as one step, each field followed through its renames. */
export class StepChain {
  constructor(private readonly steps: readonly SetDiff[]) {}

  collapsed(): SetDiff {
    const entities: SetDiff['entities'] = {};
    for (const [entity, { changes, ambiguous }] of this.steps.flatMap((step) => Object.entries(step.entities))) {
      const collapsed = entities[entity] ??= { changes: [], ambiguous: [] };
      collapsed.ambiguous.push(...ambiguous);
      for (const change of changes) this.follow(collapsed.changes, change);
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
    const at = earlier.findIndex((one) => one.kind === 'renamed' && one.to === field);
    if (at === -1) {
      earlier.push(change);

      return;
    }

    const first = earlier[at] as Renamed;
    if (change.kind !== 'renamed') {
      if (change.kind === 'removed') earlier.splice(at, 1);
      earlier.push({ ...change, field: first.from });
    } else if (first.from === change.to) earlier.splice(at, 1);
    else earlier[at] = { ...first, to: change.to };
  }
}
