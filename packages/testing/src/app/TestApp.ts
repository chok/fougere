import '@fougere/adapter-memory';
import { assertIdentityCard, identityCardOf, migrating, Topology, type App, type IdentityCard } from '@fougere/core';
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

declare module 'vitest' {
  interface ProvidedContext {
    fougereProcess?: string;
    fougerePlatform?: boolean;
  }
}

/** An app, plus the doubles standing in front of its ports and the facts it announced. */
export interface TestApp extends App {
  /** The double installed for a port, to state a return or read what was called. */
  stub<T>(port: abstract new (...args: never[]) => T): Stub<T>;
  /** What was announced under a fact's name, in order. */
  announced(fact: { name: string } | string): unknown[];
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

  const written = options.card === undefined ? undefined : assertIdentityCard(options.card, 'The card handed to testApp');
  const everyFrond = async () => (await appOptionsOf(root, { conventions: config.conventions })).fronds.map((frond) => frond.name);
  const placedApart = only === undefined ? options.process ?? provided('fougereProcess') : undefined;
  const apartFronds = placedApart ? Topology.of(config).placement(placedApart).only ?? [] : [];
  const mounted = options.platform ?? provided('fougerePlatform') ?? false;
  const apart = placedApart
    ? await Apart.start(root, apartFronds, named, mounted ? Topology.of(config).placement(placedApart).platform : [])
    : undefined;
  const crossings = new Crossings(root);
  if (apart) crossings.broken(Object.keys(options.faults ?? {}));
  const described = written?.fronds.map((frond) => frond.name) ?? [];
  const here = apart || written
    ? (only ?? await everyFrond()).filter((name) => !apartFronds.includes(name) && !described.includes(name))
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
      return identityCardOf(project);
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
        remotes: apart
          ? Object.fromEntries(apartFronds.map((name) => [name, apart.url]))
          : Object.fromEntries(unmounted.map((name) => [name, Neighbours.urlOf(name)])),
        remoteTransport: (url: string) => faulty(apart ? crossings.noting(createHttpTransport(url)) : neighbours.transport(url), options.faults ?? {}),
        config: { fronds: {}, ...(!mounted && { platform: [] }) },
      }),
    storage: () => storage,
    extensions: [migrating(storage.migrate), ...(apart ? [{ name: 'apart', down: apart.close }] : [])],
  });

  const doubles = installStubs(app, ports);

  return Object.assign(app, {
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
