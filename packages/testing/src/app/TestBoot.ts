import '@fougere/adapter-memory';
import {
  IdentityCardReader,
  migrating,
  type App,
  type IdentityCard,
  type Transport,
} from '@fougere/core';
import { Project } from '@fougere/core/node';
import { boot } from '@fougere/defaults';
import { createHttpTransport } from '@fougere/transport-http/client';
import { Crossings } from '../fault/Crossings.js';
import { faulty } from '../fault/Fault.js';
import type { Port } from '../stub/Port.js';
import { Neighbours, type Answers } from './Neighbours.js';
import { OutsideOperations } from './OutsideOperations.js';
import { SplitProcesses } from './SplitProcesses.js';
import type { Surroundings } from './Surroundings.js';
import type { TestAppOptions } from './TestAppOptions.js';
import { TestProject } from './TestProject.js';
import { TestScope } from './TestScope.js';
import { Worker } from './Worker.js';

/** One boot of `testApp()`: what the test mounts, what stands around it, and the app they make. */
export class TestBoot {
  /** The ports the test replaces. */
  readonly ports: readonly Port[];

  private readonly answers: Answers;

  private readonly card?: IdentityCard;

  private readonly crossings: Crossings;

  private readonly hasPlatform: boolean;

  private constructor(
    private readonly options: TestAppOptions,
    private readonly project: TestProject,
    private readonly frond?: string,
  ) {
    const doubles = Array.isArray(options.stub)
      ? (options.stub as readonly (Port | Answers)[])
      : [options.stub ?? {}];
    this.ports = doubles.filter((double): double is Port => typeof double === 'function');
    this.answers = Object.assign(
      {},
      ...doubles.filter((double) => typeof double !== 'function'),
    ) as Answers;
    this.card =
      options.card === undefined
        ? undefined
        : IdentityCardReader.read(options.card, 'The card handed to testApp');
    this.crossings = new Crossings(project.root);
    this.hasPlatform = options.platform ?? Worker.provided('fougerePlatform') ?? false;
  }

  static async open(options: TestAppOptions): Promise<TestBoot> {
    const path = options.testPath ?? Worker.testPath;
    const scope =
      (options.root && options.fronds) || !path ? undefined : await TestScope.find(path);
    const root = options.root ?? scope?.root ?? Project.around(process.cwd()).root;

    return new TestBoot(options, await TestProject.at(root, options.db), scope?.frond);
  }

  /** `heard` receives each event the app announces. */
  async start(heard: (event: string, payload: unknown) => void): Promise<App> {
    const surroundings = await this.surroundings();
    try {
      await this.refuseUnreached(surroundings);

      return await this.boot(surroundings, heard);
    } catch (refusal) {
      await surroundings.close?.();
      throw refusal;
    }
  }

  private boot(
    surroundings: Surroundings,
    heard: (event: string, payload: unknown) => void,
  ): Promise<App> {
    const storage = this.project.storage();
    const { mounted, remotes } = surroundings;

    return boot({
      root: this.project.root,
      onEmit: heard,
      ...(!this.options.topology && {
        ...(mounted && { only: [...mounted] }),
        remotes: { ...remotes },
        ...(surroundings.transport && {
          remoteTransport: (url: string) => surroundings.transport!(url),
        }),
        config: { fronds: {}, ...(!this.hasPlatform && { platform: [] }) },
      }),
      storage: () => storage,
      extensions: [
        migrating(storage.migrate),
        { name: 'surroundings', down: async () => surroundings.close?.() },
      ],
    });
  }

  private async surroundings(): Promise<Surroundings> {
    if (this.options.topology) return {};
    const mounted =
      this.options.fronds ?? (this.frond === undefined ? undefined : [this.frond]);
    if (mounted === undefined && (this.options.split ?? Worker.provided('fougereSplit')))
      return this.split();
    if (this.card)
      return this.around(
        mounted,
        this.card.fronds.map(({ name }) => name),
        this.card,
      );

    return mounted
      ? this.around(
          mounted,
          (await this.project.frondNames()).filter((name) => !mounted.includes(name)),
        )
      : {};
  }

  private split(): Promise<Surroundings> {
    return SplitProcesses.start(
      this.project,
      (url) => this.breaking(this.crossings.noting(createHttpTransport(url))),
      this.hasPlatform,
    );
  }

  /** The fronds `names` lists answer from a card, the one handed or the project's own. */
  private async around(
    mounted: readonly string[] | undefined,
    names: readonly string[],
    card?: IdentityCard,
  ): Promise<Surroundings> {
    const here = (mounted ?? (await this.project.frondNames())).filter(
      (name) => !names.includes(name),
    );
    const neighbours = new Neighbours(
      here,
      names,
      async () => card ?? this.project.card(),
      this.answers,
    );

    return {
      mounted: here,
      remotes: neighbours.remotes,
      transport: (url) => this.breaking(neighbours.transport(url)),
    };
  }

  private breaking(transport: Transport): Transport {
    return faulty(transport, this.options.faults ?? {});
  }

  private async refuseUnreached(surroundings: Surroundings): Promise<void> {
    const faults = Object.keys(this.options.faults ?? {});
    const answers = Object.keys(this.answers);
    if (faults.length === 0 && answers.length === 0) return;

    const card = this.card ?? (await this.project.card());
    const outside = Object.keys(surroundings.remotes ?? {});
    const isSplit = surroundings instanceof SplitProcesses;
    new OutsideOperations(card, outside).refuseUnreached('faults', faults);
    new OutsideOperations(card, isSplit ? [] : outside).refuseUnreached('stub', answers);
    if (isSplit) this.crossings.broken(faults);
  }
}
