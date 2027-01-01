import { Conventions } from '@fougere/core';
import type { SetDiff } from '@fougere/schema';
import { FrozenFrond } from '../../../src/frozen/FrozenFrond.js';
import ProjectScan from '../services/ProjectScan.js';
import type Freeze from '../entities/Freeze.js';

type Renames = Record<string, Record<string, string>>;

export interface FreezeInspection {
  version: string;
  /** The version this one follows, or absent when it is the first. */
  previous?: string;
  entities: string[];
  /** What the step contains — absent when there is nothing before to step from. */
  step?: SetDiff;
  /** Per entity, the pairs the calculation refuses to decide. Empty means it was written. */
  ambiguous: Record<string, { removed: string; added: string }[]>;
  /** Whether anything reached the disk — false while a question stands. */
  written: boolean;
}

/** Freezing a version — the artefact three readers share. */
export default class FreezeHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Record the entities as a version. */
  async execute({
    version,
    root,
    dropped,
    renamed: answers = {},
  }: {
    version: Freeze['version'];
    root?: string;
    dropped?: string;
    renamed?: Record<string, Record<string, string>>;
  }): Promise<FreezeInspection> {
    const { fronds: scanned, config } = await this.projectScan.at(root);
    const fronds = FrozenFrond.among(
      scanned,
      new Conventions(config.conventions).dirs.versions,
    );
    const renamed = this.mergeRenames([
      ...fronds.map(({ shapes }) => shapes.renames()),
      answers,
    ]);
    const drafts = await Promise.all(
      fronds.map(async ({ shapes, versions }) => {
        const previous = await versions.before(version);

        return {
          versions,
          bundle: shapes.bundle(),
          previous: previous?.name,
          step: previous && shapes.diffFrom(previous.bundle, renamed),
        };
      }),
    );

    const steps = drafts.flatMap((draft) => draft.step ?? []);
    const ambiguous = this.undecided(
      steps,
      new Set(dropped?.split(',').map((field) => field.trim())),
    );
    const written = Object.keys(ambiguous).length === 0;
    if (written) {
      await Promise.all(
        drafts.map(({ versions, bundle, previous, step: own }) =>
          versions.write(version, bundle, own && { previous, renamed, kept: {}, ...own }),
        ),
      );
    }

    return {
      version,
      previous: drafts.find((draft) => draft.previous)?.previous,
      entities: drafts.flatMap(({ bundle }) => Object.keys(bundle.$defs)),
      step: this.mergeSteps(steps),
      ambiguous,
      written,
    };
  }

  private undecided(
    steps: readonly SetDiff[],
    dropped: ReadonlySet<string>,
  ): FreezeInspection['ambiguous'] {
    const undecided: FreezeInspection['ambiguous'] = {};
    for (const [entity, { ambiguous }] of steps.flatMap((step) =>
      Object.entries(step.entities),
    )) {
      const pairs = ambiguous.filter(
        ({ removed }) => !dropped.has(`${entity}.${removed}`),
      );
      if (pairs.length > 0) undecided[entity] = [...(undecided[entity] ?? []), ...pairs];
    }

    return undecided;
  }

  private mergeRenames(sources: readonly Renames[]): Renames {
    const merged: Renames = {};
    for (const [entity, fields] of sources.flatMap((source) => Object.entries(source)))
      merged[entity] = { ...merged[entity], ...fields };

    return merged;
  }

  private mergeSteps(steps: readonly SetDiff[]): SetDiff | undefined {
    if (steps.length === 0) return undefined;

    return {
      entities: Object.fromEntries(
        steps.flatMap((step) => Object.entries(step.entities)),
      ),
      entitiesAdded: steps.flatMap((step) => step.entitiesAdded),
      entitiesRemoved: steps.flatMap((step) => step.entitiesRemoved),
    };
  }
}
