import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SchemaBundle } from '@fougere/schema';
import type { FrozenShapes, FrozenStep, FrozenVersion } from './FrozenVersion.js';

/**
 * The versions of a frond `fougere freeze` recorded, each following one other.
 *
 * Documented: [how a schema moves](https://fougere.dev/docs/data/evolve).
 */
export class FrozenVersions {
  constructor(private readonly directory: string) {}

  /** Oldest first, read by following each step's `previous`; refused when they are not one line. */
  async list(): Promise<FrozenVersion[]> {
    const entries = await readdir(this.directory, { withFileTypes: true }).catch(
      () => [],
    );
    const names = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    return this.inOrder(
      await Promise.all(
        names.map(async (name) => ({ name, step: await this.stepOf(name) })),
      ),
    );
  }

  async last(): Promise<FrozenShapes | undefined> {
    return this.shapesOf((await this.list()).at(-1));
  }

  /** The version `name` follows once recorded: the last one, or the one before it when it is the last. */
  async before(name: string): Promise<FrozenShapes | undefined> {
    const versions = await this.list();
    const index = versions.findIndex((version) => version.name === name);
    if (index === -1) return this.shapesOf(versions.at(-1));

    const next = versions[index + 1];
    if (next)
      throw new Error(
        `${name} is already recorded and ${next.name} follows it. Freeze under a new name.`,
      );

    return this.shapesOf(versions[index - 1]);
  }

  async write(name: string, bundle: SchemaBundle, step?: FrozenStep): Promise<void> {
    await mkdir(join(this.directory, name), { recursive: true });
    await this.writeJson(join(name, 'shape.json'), bundle);
    if (step) await this.writeJson(join(name, 'from.json'), step);
  }

  private inOrder(versions: FrozenVersion[]): FrozenVersion[] {
    if (versions.length === 0) return [];

    const [first, ...others] = versions.filter(
      ({ step }) => step?.previous === undefined,
    );
    if (!first) this.refuseOrder('none is the first');
    if (others.length > 0)
      this.refuseOrder(
        `${[first, ...others].map(({ name }) => name).join(', ')} are each a first one`,
      );

    const following = new Map(
      versions.map((version) => [version.step?.previous, version]),
    );
    const ordered: FrozenVersion[] = [];
    for (
      let version: FrozenVersion | undefined = first;
      version;
      version = following.get(version.name)
    )
      ordered.push(version);

    const apart = versions
      .filter((version) => !ordered.includes(version))
      .map(({ name }) => name);
    if (apart.length > 0)
      this.refuseOrder(
        `${apart.join(', ')} do not follow any version of the line that starts at ${first.name}`,
      );

    return ordered;
  }

  private refuseOrder(reason: string): never {
    throw new Error(
      `${this.directory}: versions must follow one another in a single line, and ${reason}.`,
    );
  }

  /** The step as it applies: a removed field whose column is kept is no change. */
  private async stepOf(name: string): Promise<FrozenStep | undefined> {
    const step = await this.readJson<FrozenStep>(join(name, 'from.json'));
    if (!step) return undefined;

    const { kept = {} } = step;
    const entities = Object.entries(step.entities).map(([entity, diff]) => [
      entity,
      {
        ...diff,
        changes: diff.changes.filter(
          (change) => change.kind !== 'removed' || !kept[entity]?.includes(change.field),
        ),
      },
    ]);

    return { ...step, entities: Object.fromEntries(entities) };
  }

  private async shapesOf(
    version: FrozenVersion | undefined,
  ): Promise<FrozenShapes | undefined> {
    const bundle =
      version && (await this.readJson<SchemaBundle>(join(version.name, 'shape.json')));

    return bundle && { name: version.name, bundle };
  }

  private async readJson<T>(path: string): Promise<T | undefined> {
    const text = await readFile(join(this.directory, path), 'utf8').catch(
      () => undefined,
    );

    return text === undefined ? undefined : (JSON.parse(text) as T);
  }

  private writeJson(path: string, value: object): Promise<void> {
    return writeFile(join(this.directory, path), `${JSON.stringify(value, null, 2)}\n`);
  }
}
