import {
  createAppRunner,
  Invocation,
  type App,
  type InvocationContext,
} from '@fougere/core';
import { lowerFirst } from '@fougere/schema';
import { Doubles, type Stub } from '../stub/Doubles.js';
import { Calls } from './Calls.js';
import type { Answered, Operation } from './Operation.js';
import { OutputJudge } from './OutputJudge.js';
import type { TestAppOptions } from './TestAppOptions.js';
import { TestBoot } from './TestBoot.js';

/** An app, plus the doubles standing in front of its ports and the events it announced. */
export interface TestApp extends App {
  /** The double installed for a port, to state a return or read what was called. */
  stub<T>(port: abstract new (...args: never[]) => T): Stub<T>;
  /** What was announced under an event's name, in order. */
  announced(event: { name: string } | string): unknown[];
  /**
   * What an operation this process ran called, in order, wherever the one called answers.
   * Ex: `expect(app.called('comment.list')).toEqual(['post.find'])`.
   */
  called(operation: Operation): string[];
  /**
   * Call an operation by its name, through the facade a caller meets, wherever the topology places it.
   * Ex: `app.call('post.find', { params: { id } })`.
   */
  call<Name extends Operation>(
    operation: Name,
    sent?: Partial<InvocationContext>,
  ): Promise<Answered<Name>>;
}

/** An app to ask questions of, wired the conventional way. */
export async function testApp(options: TestAppOptions = {}): Promise<TestApp> {
  const boot = await TestBoot.open(options);
  const announcements: { event: string; payload: unknown }[] = [];
  const app = await boot.start((event, payload) => {
    announcements.push({ event: lowerFirst(event), payload });
  });
  const doubles = Doubles.install(app, boot.ports);
  const calls = Calls.watch(app);
  OutputJudge.watch(app);
  const run = createAppRunner(app);

  return Object.assign(app, {
    stub: <T>(port: abstract new (...args: never[]) => T): Stub<T> =>
      doubles.for<T>(port),
    announced: (event: { name: string } | string): unknown[] => {
      const name = lowerFirst(typeof event === 'string' ? event : event.name);

      return announcements
        .filter((announcement) => announcement.event === name)
        .map(({ payload }) => payload);
    },
    called: (operation: Operation): string[] => calls.madeBy(operation),
    call: async <Name extends Operation>(
      operation: Name,
      sent: Partial<InvocationContext> = {},
    ): Promise<Answered<Name>> => {
      const dot = operation.lastIndexOf('.');
      if (dot <= 0)
        throw new Error(
          `[call] '${operation}' names no operation: write it 'address.op', as in 'post.create'.`,
        );

      return (await run(
        { address: operation.slice(0, dot), op: operation.slice(dot + 1) },
        Invocation.from(sent),
      )) as Answered<Name>;
    },
  });
}
