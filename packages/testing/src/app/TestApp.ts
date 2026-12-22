import '@fougere/adapter-memory';
import { IdentityCardReader, createAppRunner, AppCard, Invocation, migrating, Topology, type App, type IdentityCard, type InvocationContext } from '@fougere/core';
import { createHttpTransport } from '@fougere/transport-http';
import { inject, type ProvidedContext } from 'vitest';
import { loadConfig, projectRootOf } from '@fougere/core/node';
import { appOptionsOf, boot, resolveStorage } from '@fougere/defaults';
import { installStubs, type Stub } from '../stub/Stub.js';
import type { Port } from '../stub/Port.js';
import { scopeOfRun } from '../scope.js';
import { lowerFirst } from '@fougere/schema';
import type { TestAppOptions } from './TestAppOptions.js';
import { Neighbours, type Answers } from './Neighbours.js';
import { Apart } from './Apart.js';
import { faulty } from '../fault/Fault.js';
import { Crossings } from '../fault/Crossings.js';
import { Calls } from './Calls.js';
import { OutputJudge } from './OutputJudge.js';
import type { Answered, Operation } from './Operation.js';

declare module 'vitest' {
  interface ProvidedContext {
    fougereSplit?: boolean;
    fougerePlatform?: boolean;
  }
}

/** An app, plus the doubles standing in front of its ports and the facts it announced. */
export interface TestApp extends App {
  /** The double installed for a port, to state a return or read what was called. */
  stub<T>(port: abstract new (...args: never[]) => T): Stub<T>;
  /** What was announced under a fact's name, in order. */
  announced(fact: { name: string } | string): unknown[];
  /**
   * What an operation this process ran called, in order, wherever the one called answers.
   * Ex: `expect(app.called('comment.list')).toEqual(['post.find'])`.
   */
  called(operation: Operation): string[];
  /**
   * Call an operation by its name, through the facade a caller meets, wherever the topology places it.
   * Ex: `app.call('post.find', { params: { id } })`.
   */
  call<Name extends Operation>(operation: Name, sent?: Partial<InvocationContext>): Promise<Answered<Name>>;
}

/** An app to ask questions of, wired the conventional way. */
export async function testApp(options: TestAppOptions = {}): Promise<TestApp> {
  const scope = (options.root && options.fronds) ? undefined
    : await scopeOfRun(options.testPath ?? currentTestPath());

  const heard: { fact: string; payload: unknown }[] = [];
  const root = options.root ?? scope?.root ?? projectRootOf(process.cwd());
  const config = await loadConfig(root);
  const named = options.db !== undefined || Object.keys(config.sources ?? {}).length > 0;
  const storageOf = () => resolveStorage({ main: named ? { type: 'sqlite', path: options.db ?? ':memory:' } : { type: 'memory' } });
  const storage = storageOf();
  const stubs = Array.isArray(options.stub) ? options.stub : options.stub ? [options.stub as Answers] : [];
  const ports = stubs.filter((one): one is Port => typeof one === 'function');
  const answers: Answers = Object.assign({}, ...stubs.filter((one) => typeof one !== 'function'));
  const only = options.fronds ?? (scope?.frond ? [scope.frond] : undefined);

  const written = options.card === undefined ? undefined : IdentityCardReader.read(options.card, 'The card handed to testApp');
  const everyFrond = async () => (await appOptionsOf(root, { conventions: config.conventions })).fronds.map((frond) => frond.name);
  const split = only === undefined && (options.split ?? provided('fougereSplit') ?? false);
  const mounted = options.platform ?? provided('fougerePlatform') ?? false;
  const crossings = new Crossings(root);
  const calls = new Calls();
  const outgoing = (url: string) => faulty(crossings.noting(createHttpTransport(url)), options.faults ?? {});
  const processes = split ? Object.entries(config.processes ?? {}) : [];
  const urls = await Promise.all(processes.map(async () => `http://127.0.0.1:${await Apart.freePort()}`));
  const placedAt: Record<string, string> = Object.fromEntries(processes.flatMap(([, entry], index) => entry.fronds.map((frond) => [frond, urls[index]!] as const)));
  const aparts = await Promise.all(processes.map(([name, entry], index) => Apart.start({
    root,
    fronds: entry.fronds,
    port: Number(new URL(urls[index]!).port),
    remotes: Object.fromEntries(Object.entries(placedAt).filter(([frond]) => !entry.fronds.includes(frond))),
    transport: outgoing,
    named,
    platform: mounted ? Topology.of(config).placement(name).platform : [],
  })));
  if (split) crossings.broken(Object.keys(options.faults ?? {}));
  const placed = Object.keys(placedAt);
  const described = written?.fronds.map((frond) => frond.name) ?? [];
  const here = split || written
    ? (only ?? await everyFrond()).filter((name) => !placed.includes(name) && !described.includes(name))
    : only;
  const unmounted = written ? described : only === undefined ? [] : (await everyFrond()).filter((name) => !only.includes(name));

  let card: Promise<IdentityCard> | undefined;
  const cardOfWholeProject = (): Promise<IdentityCard> => card ??= (async () => {
    const whole = storageOf();
    const project = await boot({
      root,
      remotes: {},
      config: { fronds: {}, platform: [] },
      storage: () => whole,
      extensions: [migrating(whole.migrate)],
    });
    try {
      return AppCard.write(project);
    } finally {
      await project.dispose();
    }
  })();
  const neighbours = new Neighbours(written ? async () => written : cardOfWholeProject, answers);

  const app = await boot({
    onEmit: (fact, payload) => { heard.push({ fact, payload }); },
    root: options.root ?? scope?.root,
    ...(options.topology
      ? {}
      : {
        only: here,
        remotes: split ? placedAt : Object.fromEntries(unmounted.map((name) => [name, Neighbours.urlOf(name)])),
        remoteTransport: (url: string) => (split ? outgoing(url) : faulty(neighbours.transport(url), options.faults ?? {})),
        config: { fronds: {}, ...(!mounted && { platform: [] }) },
      }),
    storage: () => storage,
    extensions: [migrating(storage.migrate), ...(split ? [{ name: 'apart', down: async () => { await Promise.all(aparts.map((one) => one.close())); } }] : [])],
  });

  const doubles = installStubs(app, ports);
  calls.know(app);
  app.observe(calls.observer);
  OutputJudge.watch(app);

  const run = createAppRunner(app);

  return Object.assign(app, {
    call<Name extends Operation>(operation: Name, sent: Partial<InvocationContext> = {}): Promise<Answered<Name>> {
      const dot = operation.lastIndexOf('.');
      if (dot <= 0) throw new Error(`[call] '${operation}' names no operation: write it 'address.op', as in 'post.create'.`);

      return run({ address: operation.slice(0, dot), op: operation.slice(dot + 1) }, Invocation.from(sent)) as Promise<Answered<Name>>;
    },
    called(operation: Operation): string[] {
      return calls.of(operation);
    },
    announced(fact: { name: string } | string): unknown[] {
      const wanted = lowerFirst(typeof fact === 'string' ? fact : fact.name);

      return heard.filter((one) => lowerFirst(one.fact) === wanted).map((one) => one.payload);
    },
    stub<T>(port: abstract new (...args: never[]) => T): Stub<T> {
      const found = doubles.get(port as Port);
      if (!found) {
        throw new Error(
          `[stub] ${(port as Port).name} was not stubbed — name it: testApp({ stub: [${(port as Port).name}] }).`,
        );
      }

      return found as Stub<T>;
    },
  });
}

function vitestWorker(): { filepath?: string } | undefined {
  const globals = globalThis as { __vitest_worker__?: { filepath?: string } };

  return globals.__vitest_worker__;
}

function currentTestPath(): string | undefined {
  return vitestWorker()?.filepath;
}

function provided<K extends keyof ProvidedContext>(key: K): ProvidedContext[K] | undefined {
  return vitestWorker() ? inject(key) : undefined;
}
