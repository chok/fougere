/**
 * What the core understands of ONE project, written as JSON: the app and each process of `processes:`, booted the
 * way `fougere ports` boots them — the schema check and the seeds left out, so no row is read or written.
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

type Loose = Record<string, any>;

const repository = resolve(import.meta.dirname, '../..');
const fromPackage = (entry: string): Promise<Loose> =>
  import(pathToFileURL(join(repository, 'packages', entry)).href);

const root = resolve(process.argv[2]!);
const written = resolve(process.argv[3]!);
const coreNode = await fromPackage('core/dist/node.js');
const core = await fromPackage('core/dist/index.js');
const defaults = await fromPackage('defaults/dist/index.js');
const rest = await fromPackage('adapter/rest/dist/index.js');
const { createJiti } = (await import(
  createRequire(join(repository, 'packages/defaults/package.json')).resolve('jiti')
)) as Loose;

await installLoader();
const config = (await new coreNode.Project(root).config()) as Loose;
const processes = [undefined, ...Object.keys(config.processes ?? {}).sort()];

const boots: Record<string, unknown> = {};
for (const name of processes) boots[name ?? '(app)'] = await understood(name);

writeFileSync(
  written,
  JSON.stringify(sorted(boots), undefined, 2).replaceAll(repository, '<repo>') + '\n',
);
process.exit(0);

async function installLoader(): Promise<void> {
  const project = pathToFileURL(root + sep).href;
  coreNode.ProjectFile.loader = (file: string) =>
    createJiti(project, { interopDefault: false }).import(file);
  const conventions = new core.Conventions(
    (await new coreNode.Project(root).config()).conventions,
  );
  const jiti = createJiti(project, {
    interopDefault: false,
    alias: await new coreNode.Project(root).aliases(conventions),
  });
  coreNode.ProjectFile.loader = (file: string) => jiti.import(file);
}

async function understood(name: string | undefined): Promise<unknown> {
  let app: Loose;
  try {
    app = await defaults.bootApp(root, {
      process: name,
      extensions: [{ name: 'schema' }, { name: 'seeds' }],
    });
  } catch (error) {
    return { refused: refusalOf(error) };
  }

  try {
    return {
      fronds: fronds(app),
      surfaces: Object.fromEntries(
        surfacesOf(app).map((surface) => [
          surface ?? 'default',
          {
            operations: operations(app, surface),
            card: core.AppCard.write(app, surface),
            pageCard: core.AppCard.write(app, surface, 'page'),
            routes: routes(app, surface),
          },
        ]),
      ),
      listens: app.listensTo(),
      extensionPoints: app.extensionPoints(),
    };
  } finally {
    await app.dispose();
  }
}

/** The default surface, then every one a handler or a `surfaces:` names. */
function surfacesOf(app: Loose): (string | undefined)[] {
  const named = app.fronds.flatMap((frond: Loose) => [
    ...frond.handlers.map((handler: Loose) => handler.surface),
    ...Object.keys(frond.surfaces ?? {}),
  ]);

  return [undefined, ...[...new Set<string>(named.filter(Boolean))].sort()];
}

function refusalOf(error: unknown): unknown {
  if (error instanceof AggregateError) return error.errors.map(refusalOf);
  const { code, message, reasons } = error as {
    code?: string;
    message?: string;
    reasons?: unknown;
  };
  if (Array.isArray(reasons))
    return reasons.map((reason) => ({ ...reason, cause: undefined }));

  return { code, message: message ?? String(error) };
}

function fronds(app: Loose): unknown {
  return Object.fromEntries(
    app.fronds.map((frond: Loose) => [
      frond.name,
      {
        fromExtension: frond.fromExtension === true,
        entities: frond.entities.map((entity: Loose) => entity.name),
        handlers: frond.handlers.map((handler: Loose) => ({
          class: handler.ctor.name,
          ...told(handler, ['address', 'surface', 'extends', 'deps', 'exposed']),
          outputOverride: handler.outputOverride?.name,
          operations: [...(handler.operations ?? new Map()).keys()],
        })),
        providers: frond.providers.map((provider: Loose) => ({
          class: provider.ctor.name,
          ...told(provider, [
            'name',
            'extends',
            'deps',
            'implements',
            'abstract',
            'answers',
          ]),
          errors: refused(provider.errors),
        })),
        presenters: frond.presenters.map((presenter: Loose) => ({
          class: presenter.ctor.name,
          ...told(presenter, ['entityName', 'fields', 'fieldMeta', 'views', 'deps']),
        })),
        collectors: frond.collectors.map((collector: Loose) => ({
          class: collector.ctor.name,
          ...told(collector, ['typeName', 'deps']),
          errors: refused(collector.errors),
        })),
        seeds: frond.seeds.map((seed: Loose) => seed.entityName),
        ...told(frond, ['surfaces', 'protocols', 'ports']),
        extensions: (frond.extensions ?? []).map((one: Loose) => one.name),
        container: registrations(app, frond.name),
      },
    ]),
  );
}

/** What each method of a class refuses, as a card writes it. */
function refused(errors: Loose | undefined): Loose | undefined {
  return (
    errors &&
    Object.fromEntries(
      Object.entries(errors).map(([method, classes]) => [
        method,
        (classes as Loose[]).map(core.errorOnCard),
      ]),
    )
  );
}

function told(entry: Loose, members: string[]): Loose {
  return Object.fromEntries(members.map((member) => [member, entry[member]]));
}

/** What the frond's scope answers, and what each answer asks for. */
function registrations(app: Loose, frond: string): unknown {
  const scope = app.container.has(`frond:${frond}`)
    ? app.container.resolve(`frond:${frond}`)
    : undefined;

  return scope && Object.fromEntries(scope.dependencies());
}

function operations(app: Loose, surface?: string): unknown {
  const addresses = [
    ...new Set<string>(
      app.fronds.flatMap((frond: Loose) =>
        frond.handlers.map((handler: Loose) => handler.address),
      ),
    ),
  ];

  return Object.fromEntries(
    addresses.flatMap((address) =>
      [...(app.operationsFor(address, surface) ?? new Map()).values()].map(
        (op: Loose) => [
          op.id,
          {
            implementation: `${op.implementation?.className}.${op.implementation?.method}`,
            kind: op.kind,
            description: op.description,
            errors: op.errors?.map(core.errorOnCard),
            input: fieldsOf(op.input),
            output: fieldsOf(op.output),
            cardinality: op.cardinality,
            outputClosed: op.outputClosed,
            parameters: op.parameters.map((parameter: Loose) => ({
              name: parameter.name,
              optional: parameter.optional,
              nullable: parameter.nullable,
              undefinable: parameter.undefinable,
              binding: parameter.binding?.source,
            })),
            collectors: op.collectors,
            protocols: op.protocols,
            placement: op.placement,
            reach: op.reach,
            exposure: op.exposure,
            semantics: op.semantics,
          },
        ],
      ),
    ),
  );
}

function fieldsOf(schema: Loose | undefined): unknown {
  return schema && { name: schema.name, fields: Object.keys(schema.getFields()) };
}

function routes(app: Loose, surface?: string): unknown {
  return rest.generateRoutes(app, { surface }).map((route: Loose) => ({
    route: `${route.method} ${route.path}`,
    operation: `${route.address}.${route.operationName}`,
    successStatus: route.successStatus,
    cardinality: route.cardinality,
    creates: route.creates,
    responses: route.responses,
  }));
}

function sorted(value: unknown): unknown {
  if (typeof value === 'function') return `[function ${value.name}]`;
  if (value instanceof Map) return sorted(Object.fromEntries(value));
  if (value instanceof Set) return [...value].map(sorted);
  if (Array.isArray(value)) return value.map(sorted);
  if (value === null || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, inner]) => [key, sorted(inner)]),
  );
}
