import { ContainerError } from './ContainerError.js';
import type { RegisterOptions } from './RegisterOptions.js';

interface Building {
  name: string;
  registration: Registration;
  scope: Container;
}

interface Registration {
  build: (scope: Container) => unknown;
  dependencies: readonly string[];
  singleton: boolean;
}

/**
 * Ex: `container.register('UserService', UserService, { deps: ['UserRepository'] })`.
 */
export class Container {
  private readonly registrations = new Map<string, Registration>();
  private readonly instances = new Map<string, unknown>();
  private readonly children: Container[] = [];
  private readonly toDispose: (AsyncDisposable | Disposable)[] = [];
  private readonly resolving: Building[];
  private fallback?: (name: string) => unknown;
  private base?: Container;
  private disposal?: Promise<void>;

  constructor(private readonly parent?: Container) {
    this.resolving = parent?.resolving ?? [];
    parent?.children.push(this);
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

  resolve<T>(name: string): T {
    if (this.instances.has(name)) return this.instances.get(name) as T;

    const registration = this.find(name);
    if (registration) return this.build(name, registration) as T;
    if (this.parent) return this.parent.resolve<T>(name);

    return this.resolveFallback(name) as T;
  }

  has(name: string): boolean {
    return this.registrations.has(name) || (this.parent?.has(name) ?? false);
  }

  dependencies(): ReadonlyMap<string, readonly string[]> {
    const own = [...this.registrations].map(
      ([name, { dependencies }]) => [name, dependencies] as const,
    );

    return new Map([...(this.base?.dependencies() ?? []), ...own]);
  }

  setFallback(resolve: (name: string) => unknown): void {
    if (this.parent) this.parent.setFallback(resolve);
    else this.fallback = resolve;
  }

  createScope(): Container {
    return new Container(this);
  }

  extend(): Container {
    const child = this.createScope();
    child.base = this;

    return child;
  }

  dispose(): Promise<void> {
    this.disposal ??= this.disposeAll().finally(() => {
      this.disposal = undefined;
    });

    return this.disposal;
  }

  private async disposeAll(): Promise<void> {
    const failures = [
      ...(await Container.closeEach(this.children, (child) => child.dispose())),
      ...(await Container.closeEach(this.toDispose, Container.close)),
    ];
    this.registrations.clear();
    this.instances.clear();
    this.base = undefined;
    this.parent?.forget(this);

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
    if (this.resolving.some((one) => one.registration === registration && one.scope === this)) {
      throw new ContainerError(`dependency cycle: ${this.pathTo(name)}`);
    }

    if (registration.singleton && this.disposal) {
      throw new ContainerError(`'${name}' is asked for while its container closes, so nothing would close it.`);
    }

    this.resolving.push({ name, registration, scope: this });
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
    return [...this.resolving.map((one) => one.name), name].join(' → ');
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
    if (Container.isAsyncDisposable(value)) await value[Symbol.asyncDispose]();
    else value[Symbol.dispose]();
  }

  private static isDisposable(value: unknown): value is AsyncDisposable | Disposable {
    return Container.isAsyncDisposable(value) || typeof (value as Disposable | null | undefined)?.[Symbol.dispose] === 'function';
  }

  private static isAsyncDisposable(value: unknown): value is AsyncDisposable {
    return typeof (value as AsyncDisposable | null | undefined)?.[Symbol.asyncDispose] === 'function';
  }
}
