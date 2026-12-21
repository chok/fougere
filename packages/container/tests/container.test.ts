import { describe, it, expect } from 'vitest';
import { createContainer } from '../src/index.js';

// --- Test fixtures ---

class Logger {
  log(msg: string) { return msg; }
}

class UserRepository {
  findAll() { return ['alice', 'bob']; }
}

class UserService {
  constructor(
    private userRepository: UserRepository,
    private logger: Logger,
  ) {}

  getUsers() {
    this.logger.log('fetching users');

    return this.userRepository.findAll();
  }
}

/** Records that it was told, and in which order relative to its siblings. */
const closing = (log: string[], name: string) =>
  class {
    async [Symbol.asyncDispose]() { log.push(name); }
  };

// --- Tests ---

describe('Container', () => {
  describe('register + resolve', () => {
    it('resolves a class with no dependencies', () => {
      const container = createContainer();
      container.register('Logger', Logger);
      const logger = container.resolve<Logger>('Logger');
      expect(logger.log('hi')).toBe('hi');
    });

    it('resolves dependencies by type name (deps option)', () => {
      const container = createContainer();
      container.register('Logger', Logger);
      container.register('UserRepository', UserRepository);
      container.register('UserService', UserService, { deps: ['UserRepository', 'Logger'] });

      const service = container.resolve<UserService>('UserService');
      expect(service.getUsers()).toEqual(['alice', 'bob']);
    });

    it('resolves a pre-built value', () => {
      const container = createContainer();
      container.registerValue('config', { port: 3000 });
      expect(container.resolve('config')).toEqual({ port: 3000 });
    });
  });

  describe('has()', () => {
    it('returns true for registered names', () => {
      const container = createContainer();
      container.register('Logger', Logger);
      expect(container.has('Logger')).toBe(true);
      expect(container.has('unknown')).toBe(false);
    });
  });

  describe('lifetime', () => {
    it('transient creates a new instance each time', () => {
      const container = createContainer();
      container.register('Logger', Logger, { lifetime: 'transient' });
      const a = container.resolve('Logger');
      const b = container.resolve('Logger');
      expect(a).not.toBe(b);
    });

    it('transient is the default', () => {
      const container = createContainer();
      container.register('Logger', Logger);
      expect(container.resolve('Logger')).not.toBe(container.resolve('Logger'));
    });

    it('singleton returns the same instance', () => {
      const container = createContainer();
      container.register('Logger', Logger, { lifetime: 'singleton' });
      const a = container.resolve('Logger');
      const b = container.resolve('Logger');
      expect(a).toBe(b);
    });
  });

  describe('scope', () => {
    it('child scope inherits parent registrations', () => {
      const container = createContainer();
      container.register('Logger', Logger);

      const scope = container.createScope();
      const logger = scope.resolve<Logger>('Logger');
      expect(logger.log('scoped')).toBe('scoped');
    });

    it('child scope can override parent registrations', () => {
      const container = createContainer();
      container.registerValue('config', { env: 'prod' });

      const scope = container.createScope();
      scope.registerValue('config', { env: 'test' });

      expect(container.resolve('config')).toEqual({ env: 'prod' });
      expect(scope.resolve('config')).toEqual({ env: 'test' });
    });
  });

  describe('declare()', () => {
    it('knows a name nothing builds yet, and refuses to resolve it', () => {
      const container = createContainer();
      container.declare('Mailer');

      expect(container.has('Mailer')).toBe(false);
      expect(container.declares('Mailer')).toBe(true);
      expect(() => container.resolve('Mailer')).toThrow(/'Mailer' is declared, and nothing realizes it/);
    });

    it('lets a registration stand in its place, in the scope or in one that extends it', () => {
      const container = createContainer();
      container.declare('Mailer');
      const child = container.extend();
      child.registerValue('Mailer', 'resend');
      container.registerValue('Mailer', 'smtp');

      expect(child.resolve('Mailer')).toBe('resend');
      expect(container.resolve('Mailer')).toBe('smtp');
    });
  });

  describe('extend()', () => {
    class Greeting {
      constructor(private name: { value: string }) {}
      say() { return `hello ${this.name.value}`; }
    }

    it('builds what it takes from its parent with what it registers itself', () => {
      const parent = createContainer();
      parent.register('Greeting', Greeting, { deps: ['Name'], lifetime: 'singleton' });
      parent.registerValue('Name', { value: 'parent' });

      const child = parent.extend();
      child.registerValue('Name', { value: 'child' });

      expect(child.resolve<Greeting>('Greeting').say()).toBe('hello child');
      expect(parent.resolve<Greeting>('Greeting').say()).toBe('hello parent');
    });

    it('shares a value its parent was handed, and builds its own instance of a class', () => {
      const parent = createContainer();
      const name = { value: 'shared' };
      parent.registerValue('Name', name);
      parent.register('Greeting', Greeting, { deps: ['Name'], lifetime: 'singleton' });

      const child = parent.extend();

      expect(child.resolve('Name')).toBe(name);
      expect(child.resolve('Greeting')).not.toBe(parent.resolve('Greeting'));
    });

    it('still refuses a name registered twice by the child itself', () => {
      const child = createContainer().extend();
      child.registerValue('Name', { value: 'one' });

      expect(() => child.registerValue('Name', { value: 'two' })).toThrow(/already registered/);
    });
  });

  describe('dependencies()', () => {
    it('says what each registration of its own scope asks for', () => {
      const container = createContainer();
      container.register('Logger', Logger);
      container.registerValue('config', { env: 'prod' });

      const scope = container.createScope();
      scope.register('UserService', UserService, { deps: ['UserRepository', 'Logger'] });

      expect(container.dependencies()).toEqual(new Map([['Logger', []], ['config', []]]));
      expect(scope.dependencies()).toEqual(new Map([['UserService', ['UserRepository', 'Logger']]]));
    });

    it('reads what replaced a registration', () => {
      const container = createContainer();
      container.register('UserService', UserService, { deps: ['UserRepository', 'Logger'] });
      container.replace('UserService', UserService, { deps: ['held:UserService', 'Logger'] });

      expect(container.dependencies().get('UserService')).toEqual(['held:UserService', 'Logger']);
    });
  });

  describe('one key, one owner', () => {
    it('refuses a second registration under a name this scope holds', () => {
      const container = createContainer();
      container.register('Logger', Logger);

      expect(() => container.registerValue('Logger', new Logger())).toThrow(/'Logger' is already registered in this scope/);
      expect(() => container.register('Logger', Logger)).toThrow(/Use replace\(\)/);
    });

    it('replaces what this scope or a parent holds', () => {
      const container = createContainer();
      container.registerValue('config', { env: 'prod' });
      container.replaceValue('config', { env: 'staging' });

      const scope = container.createScope();
      scope.replaceValue('config', { env: 'test' });

      expect(container.resolve('config')).toEqual({ env: 'staging' });
      expect(scope.resolve('config')).toEqual({ env: 'test' });
    });

    it('refuses to replace a name nothing holds', () => {
      const container = createContainer();

      expect(() => container.replace('Logger', Logger)).toThrow(/'Logger' is not registered, so it cannot be replaced/);
    });
  });

  describe('fallback', () => {
    it('fabricates what no scope holds', () => {
      const container = createContainer();
      container.setFallback((name) => (name === 'remote' ? { made: true } : undefined));

      expect(container.resolve('remote')).toEqual({ made: true });
      expect(() => container.resolve('other')).toThrow();
    });

    it('answers a child, because the descent ends at the root', () => {
      const container = createContainer();
      container.setFallback(() => ({ made: true }));
      expect(container.createScope().resolve('anything')).toEqual({ made: true });
    });

    it('set from a child, lands on the root — the tree has one', () => {
      const root = createContainer();
      const scope = root.createScope();
      scope.setFallback(() => ({ made: true }));

      expect(root.resolve('anything')).toEqual({ made: true });
      expect(root.createScope().resolve('other')).toEqual({ made: true });
    });
  });

  describe('dispose', () => {
    it('tells the singletons it kept, most recent first', async () => {
      const log: string[] = [];
      const container = createContainer();
      container.register('First', closing(log, 'first'), { lifetime: 'singleton' });
      container.register('Second', closing(log, 'second'), { lifetime: 'singleton' });
      container.resolve('First');
      container.resolve('Second');

      await container.dispose();

      expect(log).toEqual(['second', 'first']);
    });

    it('says nothing to a singleton nobody ever resolved', async () => {
      const log: string[] = [];
      const container = createContainer();
      container.register('Unused', closing(log, 'unused'), { lifetime: 'singleton' });

      await container.dispose();

      expect(log).toEqual([]);
    });

    it('closes a singleton that closes synchronously', async () => {
      const log: string[] = [];
      const container = createContainer();
      container.register('Clock', class { [Symbol.dispose]() { log.push('clock'); } }, { lifetime: 'singleton' });
      container.resolve('Clock');

      await container.dispose();

      expect(log).toEqual(['clock']);
    });

    it('does not dispose a transient — its caller owns it', async () => {
      const log: string[] = [];
      const container = createContainer();
      container.register('Handler', closing(log, 'handler'));
      container.resolve('Handler');

      await container.dispose();

      expect(log).toEqual([]);
    });

    it('does not dispose a value it did not build', async () => {
      const log: string[] = [];
      const container = createContainer();
      container.registerValue('db', { [Symbol.asyncDispose]: async () => { log.push('db'); } });
      container.resolve('db');

      await container.dispose();

      expect(log).toEqual([]);
    });

    it('tells everyone even when one refuses, then reports together', async () => {
      const log: string[] = [];
      const container = createContainer();
      container.register('Bad', class { [Symbol.asyncDispose]() { throw new Error('nope'); } }, { lifetime: 'singleton' });
      container.register('Good', closing(log, 'good'), { lifetime: 'singleton' });
      container.resolve('Bad');
      container.resolve('Good');

      await expect(container.dispose()).rejects.toThrow(AggregateError);
      expect(log).toEqual(['good']);
    });

    it('closes a scope opened while its siblings were closing', async () => {
      const log: string[] = [];
      const root = createContainer();
      const scope = root.createScope();
      scope.register('X', class {
        async [Symbol.asyncDispose]() { root.createScope().register('Late', closing(log, 'late'), { lifetime: 'singleton' }); }
      }, { lifetime: 'singleton' });
      scope.resolve('X');

      await expect(root.dispose()).resolves.toBeUndefined();
    });

    it('refuses one opened after that, while what it built was closing', async () => {
      const root = createContainer();
      root.register('X', class { async [Symbol.asyncDispose]() { root.createScope(); } }, { lifetime: 'singleton' });
      root.resolve('X');

      const refused = await root.dispose().then(() => undefined, (error: AggregateError) => error);

      expect(refused).toBeInstanceOf(AggregateError);
      expect(refused!.errors[0].message).toContain('1 scope(s) still held after this one closed');
    });

    it('ignores an instance with no [Symbol.asyncDispose]', async () => {
      const container = createContainer();
      container.register('Logger', Logger, { lifetime: 'singleton' });
      container.resolve('Logger');
      await expect(container.dispose()).resolves.toBeUndefined();
    });
  });

  describe('errors', () => {
    it('throws on unregistered dependency', () => {
      const container = createContainer();
      expect(() => container.resolve('nope')).toThrow();
    });

    it('names the descent that led to a missing name', () => {
      const container = createContainer();
      container.register('A', class { constructor(_b: unknown) {} }, { deps: ['B'] });
      container.register('B', class { constructor(_z: unknown) {} }, { deps: ['Zzz'] });

      expect(() => container.resolve('A'))
        .toThrow("'Zzz' is not registered (resolving: A → B → Zzz)");
    });

    it('refuses a cycle, naming the turn', () => {
      const container = createContainer();
      container.register('A', class { constructor(_b: unknown) {} }, { deps: ['B'] });
      container.register('B', class { constructor(_a: unknown) {} }, { deps: ['A'] });

      expect(() => container.resolve('A')).toThrow('dependency cycle: A → B → A');
    });

    it('names the turn, not the path that led to it', () => {
      const container = createContainer();
      container.register('A', class { constructor(_b: unknown) {} }, { deps: ['B'] });
      container.register('B', class { constructor(_c: unknown) {} }, { deps: ['C'] });
      container.register('C', class { constructor(_b: unknown) {} }, { deps: ['B'] });

      expect(() => container.resolve('A')).toThrow('dependency cycle: A → B → C → B');
    });

    it('carries the path across scopes, since the descent continues in the parent', () => {
      const root = createContainer();
      const child = root.createScope();
      child.register('A', class { constructor(_b: unknown) {} }, { deps: ['B'] });
      root.register('B', class { constructor(_a: unknown) {} }, { deps: ['A'] });

      expect(() => child.resolve('A'))
        .toThrow("'A' is not registered (resolving: A → B → A)");
    });

    it('forgets a name whose constructor threw — the next resolution is not a cycle', () => {
      const container = createContainer();
      container.register('Boom', class { constructor() { throw new Error('db down'); } });

      expect(() => container.resolve('Boom')).toThrow('db down');
      expect(() => container.resolve('Boom')).toThrow('db down');
    });
  });
});

describe('a scope closes what it opened', () => {
  it('disposes its children, and them first', async () => {
    const order: string[] = [];
    const root = createContainer();
    const child = root.createScope();
    const grandchild = child.createScope();

    root.register('R', class { [Symbol.asyncDispose]() { order.push('root'); } }, { lifetime: 'singleton' });
    child.register('C', class { [Symbol.asyncDispose]() { order.push('child'); } }, { lifetime: 'singleton' });
    grandchild.register('G', class { [Symbol.asyncDispose]() { order.push('grandchild'); } }, { lifetime: 'singleton' });
    root.resolve('R'); child.resolve('C'); grandchild.resolve('G');

    await root.dispose();

    // Deepest first: a child may hold what its parent built, never the reverse.
    expect(order).toEqual(['grandchild', 'child', 'root']);
  });

  it('closes every sibling, and them in reverse', async () => {
    const order: string[] = [];
    const root = createContainer();
    for (const name of ['first', 'second', 'third']) {
      const child = root.createScope();
      child.register('R', class { [Symbol.asyncDispose]() { order.push(name); } }, { lifetime: 'singleton' });
      child.resolve('R');
    }

    await root.dispose();

    // Closing one removes it from the list its parent is walking — which stepped over
    // every second sibling, and left what they held open for the life of the process.
    expect(order).toEqual(['third', 'second', 'first']);
  });

  it('tells every scope even when one refuses, and carries the failures together', async () => {
    const root = createContainer();
    const child = root.createScope();
    let reached = false;

    child.register('Bad', class { [Symbol.asyncDispose]() { throw new Error('nope'); } }, { lifetime: 'singleton' });
    root.register('Good', class { [Symbol.asyncDispose]() { reached = true; } }, { lifetime: 'singleton' });
    child.resolve('Bad'); root.resolve('Good');

    await expect(root.dispose()).rejects.toThrow(AggregateError);
    expect(reached).toBe(true);
  });
});
