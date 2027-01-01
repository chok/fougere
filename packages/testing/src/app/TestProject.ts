import { AppCard, migrating, type IdentityCard } from '@fougere/core';
import { Project } from '@fougere/core/node';
import { appOptionsOf, boot, resolveStorage } from '@fougere/defaults';

type Config = Awaited<ReturnType<Project['config']>>;
type Storage = ReturnType<typeof resolveStorage>;

/** The project a test boots from, read once. */
export class TestProject {
  private wholeCard?: Promise<IdentityCard>;

  private constructor(
    readonly root: string,
    readonly config: Config,
    private readonly database?: string,
  ) {}

  static async at(root: string, database?: string): Promise<TestProject> {
    return new TestProject(root, await new Project(root).config(), database);
  }

  /** A database of its own at each call: a real engine where the project names a source, memory where it names none. */
  storage(): Storage {
    const isStored =
      this.database !== undefined || Object.keys(this.config.sources ?? {}).length > 0;

    return resolveStorage({
      main: isStored
        ? { type: 'sqlite', path: this.database ?? ':memory:' }
        : { type: 'memory' },
    });
  }

  async frondNames(): Promise<string[]> {
    const { fronds } = await appOptionsOf(this.root, {
      conventions: this.config.conventions,
    });

    return fronds.map(({ name }) => name);
  }

  /** What every frond of the project serves, read off an app of its own. */
  card(): Promise<IdentityCard> {
    return (this.wholeCard ??= this.writeCard());
  }

  private async writeCard(): Promise<IdentityCard> {
    const storage = this.storage();
    await using app = await boot({
      root: this.root,
      remotes: {},
      config: { fronds: {}, platform: [] },
      storage: () => storage,
      extensions: [migrating(storage.migrate)],
    });

    return AppCard.write(app);
  }
}
