import { ContainerError } from './ContainerError.js';
import type { RegisterOptions } from './RegisterOptions.js';

interface Registration {
  build: (scope: Container) => unknown;
  dependencies: readonly string[];
  singleton: boolean;
}

/**
 * Builds classes, each with what its constructor asks for.
 * Ex: `container.register('UserService', UserService, { deps: ['UserRepository'] })`.
 */
export class Container {
  private readonly registrations = new Map<string, Registration>();
  private readonly instances = new Map<string, unknown>();
  private readonly children: Container[] = [];
  private readonly toDispose: (AsyncDisposable | Disposable)[] = [];
  /** The names being built, shared by the whole tree: a class may ask a parent for what it needs. */
  private readonly resolving: string[];
  private fallback?: (name: string) => unknown;
  /** The scope this one extends: what it registers is built here too. */
  private base?: Container;

  constructor(private readonly parent?: Container) {
    this.resolving = parent?.resolving ?? [];
  }

  /** The container builds it. */
  register<T>(
    name: string,
    ctor: new (...args: any[]) => T,
    { deps = [], lifetime = 'transient', force }: RegisterOptions = {},
  ): void {
    const build = (scope: Container) =>
      new ctor(...deps.map((dep) => scope.resolve(dep)));

    this.add(
      name,
      { build, dependencies: deps, singleton: lifetime === 'singleton' },
      force,
    );
  }

  /** Already built, so never disposed here. */
  registerValue<T>(
    name: string,
    value: T,
    { force }: Pick<RegisterOptions, 'force'> = {},
  ): void {
    this.add(name, { build: () => value, dependencies: [], singleton: false }, force);
  }

  /** Throws when nothing answers the name; `has` asks without throwing. */
  resolve<T>(name: string): T {
    if (this.instances.has(name)) return this.instances.get(name) as T;

    const registration = this.find(name);
    if (registration) return this.build(name, registration) as T;
    if (this.parent) return this.parent.resolve<T>(name);

    return this.resolveFallback(name) as T;
  }

  /** Answers for this scope and its parents, and builds nothing. */
  has(name: string): boolean {
    return this.registrations.has(name) || (this.parent?.has(name) ?? false);
  }

  /** What each class this scope builds asks for, by name. */
  dependencies(): ReadonlyMap<string, readonly string[]> {
    const own = [...this.registrations].map(
      ([name, { dependencies }]) => [name, dependencies] as const,
    );

    return new Map([...(this.base?.dependencies() ?? []), ...own]);
  }

  /** Asked for a name no scope has; the whole tree shares one. */
  setFallback(resolve: (name: string) => unknown): void {
    if (this.parent) this.parent.setFallback(resolve);
    else this.fallback = resolve;
  }

  /** The child reads every registration above it; the parent closes it. */
  createScope(): Container {
    const child = new Container(this);
    this.children.push(child);

    return child;
  }

  /** A child that builds its parent's registrations itself, so what it registers is what they are handed. */
  extend(): Container {
    const child = this.createScope();
    child.base = this;

    return child;
  }

  /** Children first, then what this scope built, the latest first — refusals travel as one `AggregateError`. */
  async dispose(): Promise<void> {
    this.parent?.forget(this);

    const failures = [
      ...(await Container.closeEach(this.children, (child) => child.dispose())),
      ...(await Container.closeEach(this.toDispose, Container.close)),
    ];
    this.registrations.clear();
    this.instances.clear();
    this.base = undefined;

    if (this.children.length > 0) {
      failures.push(
        new ContainerError(
          `${this.children.length} scope(s) opened while this one was closing, and never closed.`,
        ),
      );
    }

    if (failures.length > 0) {
      throw new AggregateError(failures, 'one or more disposals failed');
    }
  }

  private add(name: string, registration: Registration, force = false): void {
    if (this.registrations.has(name) && !force) {
      throw new ContainerError(
        `'${name}' is already registered in this scope. Pass { force: true } to take its place.`,
      );
    }

    this.registrations.set(name, registration);
    this.instances.delete(name);
  }

  private find(name: string): Registration | undefined {
    return this.registrations.get(name) ?? this.base?.find(name);
  }

  private build(name: string, registration: Registration): unknown {
    if (this.resolving.includes(name)) {
      throw new ContainerError(`dependency cycle: ${this.pathTo(name)}`);
    }

    this.resolving.push(name);
    try {
      const value = registration.build(this);
      if (registration.singleton) {
        this.instances.set(name, value);
        if (Container.isDisposable(value)) this.toDispose.push(value);
      }

      return value;
    } finally {
      this.resolving.pop();
    }
  }

  private resolveFallback(name: string): unknown {
    const value = this.fallback?.(name);
    if (value === undefined) {
      const path = this.resolving.length > 0 ? ` (resolving: ${this.pathTo(name)})` : '';

      throw new ContainerError(`'${name}' is not registered${path}`);
    }

    this.registerValue(name, value);

    return value;
  }

  private pathTo(name: string): string {
    return [...this.resolving, name].join(' → ');
  }

  private forget(child: Container): void {
    const at = this.children.indexOf(child);
    if (at !== -1) this.children.splice(at, 1);
  }

  /** Empties the list from its end, whatever refuses on the way. */
  private static async closeEach<T>(
    list: T[],
    close: (one: T) => Promise<void>,
  ): Promise<unknown[]> {
    const failures: unknown[] = [];
    while (list.length > 0) {
      try {
        await close(list.pop()!);
      } catch (error) {
        failures.push(error);
      }
    }

    return failures;
  }

  private static async close(value: AsyncDisposable | Disposable): Promise<void> {
    if (Symbol.asyncDispose in value) await value[Symbol.asyncDispose]();
    else value[Symbol.dispose]();
  }

  private static isDisposable(value: unknown): value is AsyncDisposable | Disposable {
    return (
      typeof value === 'object' &&
      value !== null &&
      (Symbol.asyncDispose in value || Symbol.dispose in value)
    );
  }
}
