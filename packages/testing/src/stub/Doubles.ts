import { vi, type Mock } from 'vitest';
import type { Container } from '@fougere/container';
import type { App } from '@fougere/core';
import type { Port } from './Port.js';

/** The double handed in place of a port — one spy per method the port declares. */
export type Stub<T> = {
  [K in keyof T]: T[K] extends (...args: never[]) => unknown ? Mock : T[K];
};

/** The doubles a test put in place of its ports. */
export class Doubles {
  private readonly byPort = new Map<Port, Stub<unknown>>();

  private constructor() {}

  /** Puts one in every frond of this process that answers under the name of a port. */
  static install(app: App, ports: readonly Port[]): Doubles {
    const doubles = new Doubles();
    const scopes = app.fronds
      .filter(({ name }) => !(name in app.remotes))
      .map(({ name }) => app.resolve<Container>(`frond:${name}`));

    for (const port of ports) {
      const answering = scopes.filter((scope) => scope.has(port.name));
      if (answering.length === 0) {
        throw new Error(
          `[stub] No class extends ${port.name}, so there is nothing to replace. Stub a class that another one extends.`,
        );
      }
      const double = Doubles.double(port);
      for (const scope of answering)
        scope.registerValue(port.name, double, { force: true });
      doubles.byPort.set(port, double);
    }

    return doubles;
  }

  for<T>(port: Port): Stub<T> {
    const double = this.byPort.get(port);
    if (!double)
      throw new Error(
        `[stub] ${port.name} was not stubbed — name it: testApp({ stub: [${port.name}] }).`,
      );

    return double as Stub<T>;
  }

  /** Its methods are read off the prototype chain, so a double gains one the day the port does. */
  static double<T>(port: Port): Stub<T> {
    return Object.fromEntries(
      Doubles.methodsOf(port.prototype as object).map((name) => [name, vi.fn()]),
    ) as Stub<T>;
  }

  private static methodsOf(prototype: object | null): string[] {
    if (!prototype || prototype === Object.prototype) return [];
    const own = Object.entries(Object.getOwnPropertyDescriptors(prototype))
      .filter(
        ([name, { value }]) => name !== 'constructor' && typeof value === 'function',
      )
      .map(([name]) => name);

    return [
      ...new Set([
        ...own,
        ...Doubles.methodsOf(Object.getPrototypeOf(prototype) as object | null),
      ]),
    ];
  }
}
