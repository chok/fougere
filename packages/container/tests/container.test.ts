import { describe, it, expect } from 'vitest';
import { Container } from '../src/index.js';

// --- Test fixtures ---

class Logger {
  log(msg: string) {
    return msg;
  }
}

class UserRepository {
  findAll() {
    return ['alice', 'bob'];
  }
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
    async [Symbol.asyncDispose]() {
      log.push(name);
    }
  };

// --- Tests ---

describe('Container', () => {
  describe('register + resolve', () => {
    it('resolves a class with no dependencies', () => {
      const container = new Container();
      container.register('Logger', Logger);
      const logger = container.resolve<Logger>('Logger');
      expect(logger.log('hi')).toBe('hi');
    });

    it('resolves dependencies by type name (deps option)', () => {
      const container = new Container();
      container.register('Logger', Logger);
      container.register('UserRepository', UserRepository);
      container.register('UserService', UserService, {
        deps: ['UserRepository', 'Logger'],
      });

      const service = container.resolve<UserService>('UserService');
      expect(service.getUsers()).toEqual(['alice', 'bob']);
    });

    it('resolves a pre-built value', () => {
      const container = new Container();
      container.registerValue('config', { port: 3000 });
      expect(container.resolve('config')).toEqual({ port: 3000 });
    });
  });

  describe('has()', () => {
    it('returns true for registered names', () => {
      const container = new Container();
      container.register('Logger', Logger);
      expect(container.has('Logger')).toBe(true);
      expect(container.has('unknown')).toBe(false);
    });
  });

  describe('lifetime', () => {
    it('transient creates a new instance each time', () => {
      const container = new Container();
      container.register('Logger', Logger, { lifetime: 'transient' });
      const a = container.resolve('Logger');
      const b = container.resolve('Logger');
      expect(a).not.toBe(b);
    });

    it('transient is the default', () => {
      const container = new Container();
      container.register('Logger', Logger);
      expect(container.resolve('Logger')).not.toBe(container.resolve('Logger'));
    });

    it('singleton returns the same instance', () => {
      const container = new Container();
      container.register('Logger', Logger, { lifetime: 'singleton' });
      const a = container.resolve('Logger');
      const b = container.resolve('Logger');
      expect(a).toBe(b);
    });
  });

  describe('scope', () => {
    it('child scope inherits parent registrations', () => {
      const container = new Container();
      container.register('Logger', Logger);

      const scope = container.createScope();
      const logger = scope.resolve<Logger>('Logger');
      expect(logger.log('scoped')).toBe('scoped');
    });

    it('child scope can override parent registrations', () => {
      const container = new Container();
      container.registerValue('config', { env: 'prod' });

      const scope = container.createScope();
      scope.registerValue('config', { env: 'test' });

      expect(container.resolve('config')).toEqual({ env: 'prod' });
      expect(scope.resolve('config')).toEqual({ env: 'test' });
    });
  });

  describe('extend()', () => {
    class Greeting {
      constructor(private name: { value: string }) {}
      say() {
        return `hello ${this.name.value}`;
      }
    }

    it('builds what it takes from its parent with what it registers itself', () => {
      const parent = new Container();
      parent.register('Greeting', Greeting, { deps: ['Name'], lifetime: 'singleton' });
      parent.registerValue('Name', { value: 'parent' });

      const child = parent.extend();
      child.registerValue('Name', { value: 'child' });

      expect(child.resolve<Greeting>('Greeting').say()).toBe('hello child');
      expect(parent.resolve<Greeting>('Greeting').say()).toBe('hello parent');
    });

    it('shares a value its parent was handed, and builds its own instance of a class', () => {
      const parent = new Container();
      const name = { value: 'shared' };
      parent.registerValue('Name', name);
      parent.register('Greeting', Greeting, { deps: ['Name'], lifetime: 'singleton' });

      const child = parent.extend();

      expect(child.resolve('Name')).toBe(name);
      expect(child.resolve('Greeting')).not.toBe(parent.resolve('Greeting'));
    });

    it('does not dispose a value its parent was handed', async () => {
      const log: string[] = [];
      const parent = new Container();
      parent.registerValue('db', {
        [Symbol.asyncDispose]: async () => {
          log.push('db');
        },
      });
      const child = parent.extend();
      child.resolve('db');

      await child.dispose();

      expect(log).toEqual([]);
    });

    it('builds what its parent registers later with what it registers itself', () => {
      const parent = new Container();
      parent.registerValue('Name', { value: 'parent' });
      const child = parent.extend();
      child.registerValue('Name', { value: 'child' });

      parent.register('Greeting', Greeting, { deps: ['Name'] });

      expect(child.resolve<Greeting>('Greeting').say()).toBe('hello child');
    });

    it('takes the place of what its parent registered, once', () => {
      const parent = new Container();
      parent.registerValue('Name', { value: 'parent' });
      const child = parent.extend();

      child.registerValue('Name', { value: 'child' });

      expect(() => child.registerValue('Name', { value: 'again' })).toThrow(
        /already registered/,
      );
    });

    it('says what its parent registers asks for, as it builds that too', () => {
      const parent = new Container();
      parent.register('Greeting', Greeting, { deps: ['Name'] });
      const child = parent.extend();
      child.register('Name', class {}, { deps: ['Greeting'] });

      expect(child.dependencies()).toEqual(
        new Map([
          ['Greeting', ['Name']],
          ['Name', ['Greeting']],
        ]),
      );
    });

    it('builds nothing of its parent once closed', async () => {
      const closed: unknown[] = [];
      class Pool {
        [Symbol.dispose]() {
          closed.push(this);
        }
      }
      const parent = new Container();
      parent.register('Pool', Pool, { lifetime: 'singleton' });
      const child = parent.extend();
      await child.dispose();

      const pool = child.resolve('Pool');
      await parent.dispose();

      expect(closed).toEqual([pool]);
    });

    it('still refuses a name registered twice by the child itself', () => {
      const child = new Container().extend();
      child.registerValue('Name', { value: 'one' });

      expect(() => child.registerValue('Name', { value: 'two' })).toThrow(
        /already registered/,
      );
    });
  });

  describe('dependencies()', () => {
    it('says what each registration of its own scope asks for', () => {
      const container = new Container();
      container.register('Logger', Logger);
      container.registerValue('config', { env: 'prod' });

      const scope = container.createScope();
      scope.register('UserService', UserService, { deps: ['UserRepository', 'Logger'] });

      expect(container.dependencies()).toEqual(
        new Map([
          ['Logger', []],
          ['config', []],
        ]),
      );
      expect(scope.dependencies()).toEqual(
        new Map([['UserService', ['UserRepository', 'Logger']]]),
      );
    });

    it('reads what replaced a registration', () => {
      const container = new Container();
      container.register('UserService', UserService, {
        deps: ['UserRepository', 'Logger'],
      });
      container.register('UserService', UserService, {
        deps: ['held:UserService', 'Logger'],
        force: true,
      });

      expect(container.dependencies().get('UserService')).toEqual([
        'held:UserService',
        'Logger',
      ]);
    });
  });

  describe('one key, one owner', () => {
    it('refuses a second registration under a name this scope holds', () => {
      const container = new Container();
      container.register('Logger', Logger);

      expect(() => container.registerValue('Logger', new Logger())).toThrow(
        /'Logger' is already registered in this scope/,
      );
      expect(() => container.register('Logger', Logger)).toThrow(
        /Pass \{ force: true \}/,
      );
    });

    it('replaces what this scope has when told to', () => {
      const container = new Container();
      container.registerValue('config', { env: 'prod' });
      container.registerValue('config', { env: 'staging' }, { force: true });

      expect(container.resolve('config')).toEqual({ env: 'staging' });
    });
  });

  describe('fallback', () => {
    it('fabricates what no scope holds', () => {
      const container = new Container();
      container.setFallback((name) => (name === 'remote' ? { made: true } : undefined));

      expect(container.resolve('remote')).toEqual({ made: true });
      expect(() => container.resolve('other')).toThrow();
    });

    it('answers a child, because the descent ends at the root', () => {
      const container = new Container();
      container.setFallback(() => ({ made: true }));
      expect(container.createScope().resolve('anything')).toEqual({ made: true });
    });

    it('set from a child, lands on the root — the tree has one', () => {
      const root = new Container();
      const scope = root.createScope();
      scope.setFallback(() => ({ made: true }));

      expect(root.resolve('anything')).toEqual({ made: true });
      expect(root.createScope().resolve('other')).toEqual({ made: true });
    });
  });

  describe('dispose', () => {
    it('tells the singletons it kept, most recent first', async () => {
      const log: string[] = [];
      const container = new Container();
      container.register('First', closing(log, 'first'), { lifetime: 'singleton' });
      container.register('Second', closing(log, 'second'), { lifetime: 'singleton' });
      container.resolve('First');
      container.resolve('Second');

      await container.dispose();

      expect(log).toEqual(['second', 'first']);
    });

    it('says nothing to a singleton nobody ever resolved', async () => {
      const log: string[] = [];
      const container = new Container();
      container.register('Unused', closing(log, 'unused'), { lifetime: 'singleton' });

      await container.dispose();

      expect(log).toEqual([]);
    });

    it('closes a singleton that closes synchronously', async () => {
      const log: string[] = [];
      const container = new Container();
      container.register(
        'Clock',
        class {
          [Symbol.dispose]() {
            log.push('clock');
          }
        },
        { lifetime: 'singleton' },
      );
      container.resolve('Clock');

      await container.dispose();

      expect(log).toEqual(['clock']);
    });

    it('does not dispose a transient — its caller owns it', async () => {
      const log: string[] = [];
      const container = new Container();
      container.register('Handler', closing(log, 'handler'));
      container.resolve('Handler');

      await container.dispose();

      expect(log).toEqual([]);
    });

    it('does not dispose a value it did not build', async () => {
      const log: string[] = [];
      const container = new Container();
      container.registerValue('db', {
        [Symbol.asyncDispose]: async () => {
          log.push('db');
        },
      });
      container.resolve('db');

      await container.dispose();

      expect(log).toEqual([]);
    });

    it('tells everyone even when one refuses, then reports together', async () => {
      const log: string[] = [];
      const container = new Container();
      container.register(
        'Bad',
        class {
          [Symbol.asyncDispose]() {
            throw new Error('nope');
          }
        },
        { lifetime: 'singleton' },
      );
      container.register('Good', closing(log, 'good'), { lifetime: 'singleton' });
      container.resolve('Bad');
      container.resolve('Good');

      await expect(container.dispose()).rejects.toThrow(AggregateError);
      expect(log).toEqual(['good']);
    });

    it('closes a scope opened while its siblings were closing', async () => {
      const log: string[] = [];
      const root = new Container();
      const scope = root.createScope();
      scope.register(
        'X',
        class {
          async [Symbol.asyncDispose]() {
            root
              .createScope()
              .register('Late', closing(log, 'late'), { lifetime: 'singleton' });
          }
        },
        { lifetime: 'singleton' },
      );
      scope.resolve('X');

      await expect(root.dispose()).resolves.toBeUndefined();
    });

    it('refuses one opened after that, while what it built was closing', async () => {
      const root = new Container();
      root.register(
        'X',
        class {
          async [Symbol.asyncDispose]() {
            root.createScope();
          }
        },
        { lifetime: 'singleton' },
      );
      root.resolve('X');

      const refused = await root.dispose().then(
        () => undefined,
        (error: AggregateError) => error,
      );

      expect(refused).toBeInstanceOf(AggregateError);
      expect(refused!.errors[0].message).toContain(
        '1 scope(s) opened while this one was closing',
      );
    });

    it('ignores an instance with no [Symbol.asyncDispose]', async () => {
      const container = new Container();
      container.register('Logger', Logger, { lifetime: 'singleton' });
      container.resolve('Logger');
      await expect(container.dispose()).resolves.toBeUndefined();
    });
  });

  describe('errors', () => {
    it('throws on unregistered dependency', () => {
      const container = new Container();
      expect(() => container.resolve('nope')).toThrow();
    });

    it('names the descent that led to a missing name', () => {
      const container = new Container();
      container.register(
        'A',
        class {
          constructor(_b: unknown) {}
        },
        { deps: ['B'] },
      );
      container.register(
        'B',
        class {
          constructor(_z: unknown) {}
        },
        { deps: ['Zzz'] },
      );

      expect(() => container.resolve('A')).toThrow(
        "'Zzz' is not registered (resolving: A → B → Zzz)",
      );
    });

    it('refuses a cycle, naming the turn', () => {
      const container = new Container();
      container.register(
        'A',
        class {
          constructor(_b: unknown) {}
        },
        { deps: ['B'] },
      );
      container.register(
        'B',
        class {
          constructor(_a: unknown) {}
        },
        { deps: ['A'] },
      );

      expect(() => container.resolve('A')).toThrow('dependency cycle: A → B → A');
    });

    it('names the turn, not the path that led to it', () => {
      const container = new Container();
      container.register(
        'A',
        class {
          constructor(_b: unknown) {}
        },
        { deps: ['B'] },
      );
      container.register(
        'B',
        class {
          constructor(_c: unknown) {}
        },
        { deps: ['C'] },
      );
      container.register(
        'C',
        class {
          constructor(_b: unknown) {}
        },
        { deps: ['B'] },
      );

      expect(() => container.resolve('A')).toThrow('dependency cycle: A → B → C → B');
    });

    it('carries the path across scopes, since the descent continues in the parent', () => {
      const root = new Container();
      const child = root.createScope();
      child.register(
        'A',
        class {
          constructor(_b: unknown) {}
        },
        { deps: ['B'] },
      );
      root.register(
        'B',
        class {
          constructor(_a: unknown) {}
        },
        { deps: ['A'] },
      );

      expect(() => child.resolve('A')).toThrow(
        "'A' is not registered (resolving: A → B → A)",
      );
    });

    it.each<[string, (parent: Container) => void]>([
      ['a value', (parent) => parent.registerValue('A', 'of the parent')],
      ['a class', (parent) => parent.register('A', class {})],
      [
        'a singleton',
        (parent) => parent.register('A', class {}, { lifetime: 'singleton' }),
      ],
    ])('tells the A of a scope from the A of its parent: %s', (_kind, registerA) => {
      const parent = new Container();
      registerA(parent);
      parent.register(
        'B',
        class {
          constructor(readonly a: unknown) {}
        },
        { deps: ['A'] },
      );
      const child = parent.createScope();
      child.register(
        'A',
        class {
          constructor(readonly b: { a: unknown }) {}
        },
        { deps: ['B'] },
      );

      expect(child.resolve<{ b: { a: unknown } }>('A').b.a).toBeDefined();
    });

    it('finds a cycle through what a scope takes from the one it extends', () => {
      const base = new Container();
      base.register(
        'A',
        class {
          constructor(_b: unknown) {}
        },
        { deps: ['B'] },
      );
      base.register('B', class {});
      const child = base.extend();
      child.register(
        'B',
        class {
          constructor(_a: unknown) {}
        },
        { deps: ['A'] },
      );

      expect(() => child.resolve('A')).toThrow('dependency cycle: A → B → A');
    });

    it('forgets a name whose constructor threw — the next resolution is not a cycle', () => {
      const container = new Container();
      container.register(
        'Boom',
        class {
          constructor() {
            throw new Error('db down');
          }
        },
      );

      expect(() => container.resolve('Boom')).toThrow('db down');
      expect(() => container.resolve('Boom')).toThrow('db down');
    });
  });
});

describe('a scope closes what it opened', () => {
  it('disposes its children, and them first', async () => {
    const order: string[] = [];
    const root = new Container();
    const child = root.createScope();
    const grandchild = child.createScope();

    root.register(
      'R',
      class {
        [Symbol.asyncDispose]() {
          order.push('root');
        }
      },
      { lifetime: 'singleton' },
    );
    child.register(
      'C',
      class {
        [Symbol.asyncDispose]() {
          order.push('child');
        }
      },
      { lifetime: 'singleton' },
    );
    grandchild.register(
      'G',
      class {
        [Symbol.asyncDispose]() {
          order.push('grandchild');
        }
      },
      { lifetime: 'singleton' },
    );
    root.resolve('R');
    child.resolve('C');
    grandchild.resolve('G');

    await root.dispose();

    // Deepest first: a child may hold what its parent built, never the reverse.
    expect(order).toEqual(['grandchild', 'child', 'root']);
  });

  it('closes every sibling, and them in reverse', async () => {
    const order: string[] = [];
    const root = new Container();
    for (const name of ['first', 'second', 'third']) {
      const child = root.createScope();
      child.register(
        'R',
        class {
          [Symbol.asyncDispose]() {
            order.push(name);
          }
        },
        { lifetime: 'singleton' },
      );
      child.resolve('R');
    }

    await root.dispose();

    // Closing one removes it from the list its parent is walking — which stepped over
    // every second sibling, and left what they held open for the life of the process.
    expect(order).toEqual(['third', 'second', 'first']);
  });

  it('tells every scope even when one refuses, and carries the failures together', async () => {
    const root = new Container();
    const child = root.createScope();
    let reached = false;

    child.register(
      'Bad',
      class {
        [Symbol.asyncDispose]() {
          throw new Error('nope');
        }
      },
      { lifetime: 'singleton' },
    );
    root.register(
      'Good',
      class {
        [Symbol.asyncDispose]() {
          reached = true;
        }
      },
      { lifetime: 'singleton' },
    );
    child.resolve('Bad');
    root.resolve('Good');

    await expect(root.dispose()).rejects.toThrow(AggregateError);
    expect(reached).toBe(true);
  });

  describe('closed twice at once', () => {
    class Database {
      isOpen = true;
      async [Symbol.asyncDispose]() {
        this.isOpen = false;
      }
    }
    const saved: boolean[] = [];
    class Journal {
      constructor(private readonly database: Database) {}
      async [Symbol.asyncDispose]() {
        await new Promise((done) => setTimeout(done, 5));
        saved.push(this.database.isOpen);
      }
    }
    const opened = () => {
      const parent = new Container();
      parent.register('Database', Database, { lifetime: 'singleton' });
      const child = parent.createScope();
      child.register('Journal', Journal, { deps: ['Database'], lifetime: 'singleton' });
      child.resolve('Journal');

      return { parent, child };
    };

    it('closes once, each value after those that use it', async () => {
      saved.length = 0;
      const { parent } = opened();
      await Promise.all([parent.dispose(), parent.dispose()]);
      expect(saved).toEqual([true]);
    });

    it('waits for a scope that is closing on its own', async () => {
      saved.length = 0;
      const { parent, child } = opened();
      await Promise.all([child.dispose(), parent.dispose()]);
      expect(saved).toEqual([true]);
    });
  });

  it('closes a value by what it can do, not by a name it carries', async () => {
    const container = new Container();
    let isClosed = false;
    container.register(
      'Port',
      class {
        [Symbol.asyncDispose] = undefined;
        [Symbol.dispose]() {
          isClosed = true;
        }
      },
      { lifetime: 'singleton' },
    );
    container.resolve('Port');
    await container.dispose();

    expect(isClosed).toBe(true);
  });
});

describe('a scope made by hand', () => {
  it('is closed by its parent, like one of createScope()', async () => {
    let isClosed = false;
    const parent = new Container();
    const child = new Container(parent);
    child.register(
      'Socket',
      class {
        [Symbol.dispose]() {
          isClosed = true;
        }
      },
      { lifetime: 'singleton' },
    );
    child.resolve('Socket');
    await parent.dispose();

    expect(isClosed).toBe(true);
  });
});
