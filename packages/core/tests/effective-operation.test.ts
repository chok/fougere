import { describe, expect, it } from 'vitest';
import { WrittenOperation } from '../src/frond/WrittenOperation.js';
import { Format, entity, primary, text } from '@fougere/schema';
import {
  Protocols,
  createApp,
  createAppRunner,
  EffectiveOperationModel,
  type FrondDescriptor,
  type HandlerEntry,
} from '../src/index.js';
import { EFFECTIVE_OPERATION_SEMANTICS } from '../src/operation/EffectiveOperationSemantics.js';
import { AppCard } from '../src/boot/AppCard.js';
import fixture from './fixtures-collector-input/fronds.js';
import overrideFixture from './fixtures-operation-override/fronds.js';

const contractOf = (...args: ConstructorParameters<typeof WrittenOperation>) =>
  new WrittenOperation(...args).contract();

for (const name of ['rest', 'graphql'])
  Protocols.register(name, { format: Format.object(`protocol/${name}`).closed() });

declare module '../src/index.js' {
  interface FougereProtocols {
    rest: object;
    graphql: object;
  }
}

describe('EffectiveOperation as the shared runtime contract', () => {
  it('carries the resolved handler, kind, provenance, placement, exposure and absence semantics', async () => {
    const model = EffectiveOperationModel.fromDescriptors(fixture, {
      protocols: { rest: {} },
    });
    const handler = fixture[0]!.handlers[0]!;
    const operation = model.forHandler(handler).get('collectorFirst')!;

    expect(model.resolutionDiagnostics).toEqual([]);
    expect(operation).toMatchObject({
      id: 'blog/default/Post.collectorFirst',
      operation: 'Post.collectorFirst',
      name: 'collectorFirst',
      kind: 'command',
      kindSource: 'explicit',
      handler: { className: 'PostHandler', address: 'post' },
      implementation: { className: 'PostHandler', method: 'collectorFirst' },
      frond: 'blog',
      placement: 'local',
      exposure: { surfaces: ['default'], adapters: ['rest'] },
      semantics: EFFECTIVE_OPERATION_SEMANTICS,
    });
    expect(
      operation.parameters.map((parameter) => ({
        position: parameter.position,
        name: parameter.name,
        source: parameter.binding.source,
        optional: parameter.optional,
        undefinable: parameter.undefinable,
      })),
    ).toEqual([
      {
        position: 0,
        name: 'user',
        source: { kind: 'collector', typeName: 'user' },
        optional: true,
        undefinable: true,
      },
      {
        position: 1,
        name: 'input',
        source: { kind: 'input' },
        optional: false,
        undefinable: false,
      },
    ]);
    expect(operation.collectors).toEqual([
      expect.objectContaining({
        parameter: 'user',
        typeName: 'user',
        className: 'CurrentUserCollector',
        frond: 'blog',
      }),
    ]);
    expect(operation.input?.getFields()).toHaveProperty('title');
  });

  it('feeds the same resolved kind and contract to boot and discovery', async () => {
    await using app = await createApp({
      fronds: fixture,
      protocols: { rest: {} },
    });

    const operation = app.operationsFor('post')?.get('bodyFirst');
    const cardOperation = AppCard.write(app)
      .fronds[0]!.facades.find((facade) => facade.name === 'post')!
      .ops.find((op) => op.name === 'bodyFirst');

    expect(operation?.kind).toBe('command');
    expect(operation?.binding.map((binding) => binding.source.kind)).toEqual([
      'input',
      'collector',
    ]);
    expect(cardOperation?.kind).toBe(operation?.kind);
    expect(Object.keys(app.facadeFor('post')!)).toEqual(['bodyFirst', 'collectorFirst']);
  });

  it('executes a resolved handler/method override identically through the facade and runner', async () => {
    await using app = await createApp({ fronds: overrideFixture });
    const operation = app.operationsFor('post')!.get('publish')!;
    const invocation = {
      params: {},
      query: {},
      state: {},
      input: { id: 'p1', title: 'Canonical', handledBy: 'caller' },
    };

    expect(operation.implementation).toMatchObject({
      className: 'ArchiveHandler',
      address: 'archive',
      method: 'execute',
    });
    await expect(app.facadeFor('post')!.publish!(invocation)).resolves.toMatchObject({
      handledBy: 'delegate',
    });
    await expect(
      createAppRunner(app)({ address: 'post', op: 'publish' }, invocation),
    ).resolves.toMatchObject({ handledBy: 'delegate' });
  });
});

describe('deterministic operation resolution', () => {
  class Post extends entity({ id: primary(), title: text() }) {}
  class PostHandler {
    publish(_input: unknown, _id: string) {}
    execute(_token: unknown) {}
    computeReport() {}
    findAndArchive() {}
  }

  const handler: HandlerEntry = {
    name: 'Facade<PostHandler>',
    address: 'post',
    ctor: PostHandler,
    operations: new Map([
      [
        'publish',
        {
          ...contractOf('publish', {
            params: { input: Post, id: 'string' },
            output: Post,
          }),
        },
      ],
      ['execute', contractOf('execute', { params: { token: { raw: 'OpaqueToken' } } })],
      ['computeReport', contractOf('computeReport', { params: {} })],
      ['findAndArchive', contractOf('findAndArchive', { params: {} })],
    ]),
    asks: [],
    deps: [],
    filePath: '/app/fronds/blog/handlers/PostHandler.ts',
    exposed: true,
  };

  const frond: FrondDescriptor = {
    name: 'blog',
    source: { path: '/app/fronds/blog', package: '@fronds/blog' },
    providers: [],
    entities: [
      {
        name: 'post',
        entityClass: Post,
        filePath: '/app/fronds/blog/entities/Post.ts',
        exposed: true,
      },
    ],
    handlers: [handler],
    presenters: [],
    collectors: [],
    seeds: [],

    surfaces: { public: ['post'] },
    operationsOverrides: {
      'post.publish': {
        kind: 'command',
        // Deliberately reversed: array order is not semantic authority.
        binding: [
          { name: 'id', source: { kind: 'param', name: 'id' }, optional: false },
          { name: 'input', source: { kind: 'input' }, optional: false },
        ],
      },
      'post.execute': { kind: 'command' },
    },
  };

  it('accepts one interpretation and normalizes an explicit binding by parameter name', () => {
    const model = EffectiveOperationModel.fromDescriptors([frond], {
      remotes: { blog: 'https://blog.internal' },
      protocols: { graphql: {}, rest: {} },
    });
    const operation = model.forHandler(handler).get('publish')!;

    expect(operation.binding.map((binding) => binding.name)).toEqual(['input', 'id']);
    expect(operation.binding.map((binding) => binding.source.kind)).toEqual([
      'input',
      'param',
    ]);
    expect(operation).toMatchObject({
      frond: 'blog',
      placement: 'remote',
      remote: 'https://blog.internal',
    });
    expect(operation.exposure).toEqual({
      surfaces: ['default', 'public'],
      adapters: ['graphql', 'rest'],
    });
  });

  it('refuses a parameter with no provenance, and reads a name with no read verb as a command', () => {
    const model = EffectiveOperationModel.fromDescriptors([frond]);

    expect(model.forHandler(handler).has('execute')).toBe(false);
    expect(model.forHandler(handler).get('computeReport')?.kind).toBe('command');
    expect(model.forHandler(handler).get('findAndArchive')?.kind).toBe('command');
    expect(model.resolutionDiagnostics).toEqual([
      expect.objectContaining({
        code: 'parameter-binding-unknown',
        subject: 'PostHandler.execute(token)',
      }),
    ]);
  });
});
