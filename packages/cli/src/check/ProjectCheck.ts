import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import safeRegex from 'safe-regex';
import {
  adaptersOf,
  crossFrondImports,
  handlerDeclarations,
  outsideConventions,
  testsReachingCode,
} from '@fougere/compiler';
import {
  EffectiveOperationModel,
  LogThreshold,
  Conventions,
  Topology,
  type Diagnostic,
} from '@fougere/core';
import { Project, ProjectFile, FACADE } from '@fougere/core/node';
import { Shapes } from '@fougere/schema';
import type { ScannedProject } from '../ScannedProject.js';
import { EntityGraph } from '../graph/EntityGraph.js';
import { FrondsFile } from './FrondsFile.js';

type Warning = Omit<Diagnostic, 'severity'>;

/** What does not hold in a project, one method per rule; read from its declarations, without booting it. */
export class ProjectCheck {
  /** From this many entities, groups with no relation between them are worth a frond each. */
  private static readonly SPLIT_FROM = 6;

  private static readonly WORKER_FILES = [
    'wrangler.jsonc',
    'wrangler.json',
    'wrangler.toml',
  ];

  constructor(private readonly project: ScannedProject) {}

  async findings(): Promise<Diagnostic[]> {
    const warnings = [
      ...this.separateDomains(),
      ...(await this.unknownAdapters()),
      ...this.slowPatterns(),
      ...(await this.fromSources()),
      ...this.staleFacade(),
      ...this.stateWithoutContext(),
      ...(await new FrondsFile(this.project).missing()),
    ];

    const operations = this.operations();

    return [
      ...operations,
      ...(await this.startRefusals()).filter(
        (refusal) =>
          !operations.some(
            ({ code, subject }) => code === refusal.code && subject === refusal.subject,
          ),
      ),
      ...warnings.map((warning): Diagnostic => ({ severity: 'warning', ...warning })),
    ];
  }

  /** What `fougere dev` would refuse to start on. */
  private async startRefusals(): Promise<Diagnostic[]> {
    const { root, config, source, vocabulary = [] } = this.project;
    const file = new Project(root).frondsFile;
    const read = file
      ? await new ProjectFile(file).appOptions()
      : { fronds: source, vocabulary: vocabulary.map(({ term }) => term) };
    const { refusalsOf } = await import('@fougere/defaults');
    const level = LogThreshold.level;
    LogThreshold.level = 'error';
    try {
      return (await refusalsOf(root, config, read)).map((reason) => ({
        severity: 'blocking',
        ...reason,
      }));
    } finally {
      LogThreshold.level = level;
    }
  }

  private operations(): readonly Diagnostic[] {
    const { fronds, diagnostics, config } = this.project;

    return EffectiveOperationModel.fromDescriptors(fronds, {
      diagnostics,
      remotes: new Topology(config).addresses(),
      protocols: config.protocols,
    }).diagnostics;
  }

  private separateDomains(): Warning[] {
    const [frond, ...others] = this.project.fronds;
    if (!frond || others.length > 0) return [];

    const graph = new EntityGraph([frond]);
    const domains = graph.joined();
    if (domains.length < 2 || graph.nodes.size < ProjectCheck.SPLIT_FROM) return [];

    return [
      {
        code: 'frond-holds-several-domains',
        filePath: frond.source.path,
        message:
          `The frond '${frond.name}' has ${domains.length} groups of entities with no relation between them ` +
          `(${domains.map(({ name }) => name).join(', ')}). A ref() is missing, or they are separate fronds — see \`fougere graph\`.`,
      },
    ];
  }

  private async unknownAdapters(): Promise<Warning[]> {
    const installed = await adaptersOf(this.project.root);
    if (installed.length === 0) return [];

    return this.entities().flatMap(({ name, filePath, entityClass }) =>
      Object.keys(entityClass.getAdapters() ?? {})
        .filter((adapter) => !installed.includes(adapter))
        .map((adapter) => ({
          code: 'unknown-adapter',
          filePath,
          subject: name,
          message:
            `has \`adapters: { ${adapter} }\`, but no installed adapter is named ${adapter} ` +
            `(installed: ${installed.join(', ')}). Check the spelling, or add the dependency.`,
        })),
    );
  }

  private slowPatterns(): Warning[] {
    return this.entities().flatMap(({ name, filePath, entityClass }) =>
      Object.entries(entityClass.getFields()).flatMap(([field, { shape }]) =>
        Shapes.patterns(shape)
          .filter((pattern) => !safeRegex(pattern))
          .map((pattern) => ({
            code: 'super-linear-pattern',
            filePath,
            subject: `${name}.${field}`,
            message:
              `has \`pattern: ${JSON.stringify(pattern)}\`, a nested repetition that can take seconds ` +
              'to check on some inputs and block the server. Rewrite the repeated group, or limit the field with `max`.',
          })),
      ),
    );
  }

  /** What the compiler reads in the files themselves. */
  private async fromSources(): Promise<Warning[]> {
    const { root, fronds, config } = this.project;
    const conventions = new Conventions(config.conventions);
    const [imports, tests, unplaced, declarations] = await Promise.all([
      crossFrondImports(fronds),
      testsReachingCode(root, fronds, conventions),
      outsideConventions(fronds, conventions),
      handlerDeclarations(fronds, conventions),
    ]);

    return [
      ...imports.map(({ rule, filePath, message }) => ({
        code: rule,
        filePath,
        message,
      })),
      ...tests.map(({ rule, filePath, target, message }) => ({
        code: rule,
        filePath,
        subject: target,
        message,
      })),
      ...unplaced.map(({ rule, filePath, frond, message }) => ({
        code: rule,
        filePath,
        subject: frond,
        message,
      })),
      ...declarations.map(({ rule, filePath, handler, subject, message }) => ({
        code: rule,
        filePath,
        subject: `${handler}.${subject}`,
        message,
      })),
    ];
  }

  private staleFacade(): Warning[] {
    const facade = join(this.project.root, FACADE);
    const written = this.modifiedAt(facade);
    const newer = this.project.fronds
      .flatMap(({ handlers }) => handlers)
      .filter(({ filePath }) => (this.modifiedAt(filePath) ?? 0) > (written ?? Infinity));
    if (newer.length === 0) return [];

    return [
      {
        code: 'facade-stale',
        filePath: facade,
        subject: `${newer.length} handler${newer.length > 1 ? 's' : ''}`,
        message:
          '@fronds/facade is older than the handlers, so pages are checked against old operations. Run `fougere build`.',
      },
    ];
  }

  private stateWithoutContext(): Warning[] {
    const names = Object.keys(this.project.config.state ?? {});
    const file = ProjectCheck.WORKER_FILES.map((name) =>
      join(this.project.root, name),
    ).find((path) => this.modifiedAt(path) !== undefined);
    if (
      names.length === 0 ||
      !file ||
      /["']nodejs_compat["']/.test(readFileSync(file, 'utf8'))
    )
      return [];

    return [
      {
        code: 'state-without-async-context',
        filePath: file,
        subject: names.join(', '),
        message:
          '`state:` keeps what callers write, and this Worker has no `nodejs_compat`, so every `state.set` is refused. ' +
          'Add "nodejs_compat" to compatibility_flags.',
      },
    ];
  }

  private entities() {
    return this.project.fronds.flatMap(({ entities }) => entities);
  }

  private modifiedAt(path: string): number | undefined {
    return statSync(path, { throwIfNoEntry: false })?.mtimeMs;
  }
}
