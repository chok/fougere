import { Key } from '../wire/Key.js';
import type { Container } from '@fougere/container';
import { Graph } from '@fougere/graph';
import type { Conventions } from '../config/Conventions.js';
import { FrondKey } from '../config/FrondKey.js';
import type { Frond } from '../descriptor/Frond.js';
import type { Fronds } from '../descriptor/Fronds.js';
import type { Subject } from '../descriptor/Subject.js';
import type { Diagnostic } from '../diagnostic.js';
import { FrondPorts } from './FrondPorts.js';
import type { Remotes } from './Remotes.js';

/** What the classes of an app ask for, against what the scope of each frond answers once everything is registered. */
export class ScopeChecks {
  constructor(
    private readonly container: Container,
    private readonly fronds: Fronds,
    private readonly remotes: Remotes | undefined,
    private readonly conventions: Conventions,
    /** What the rest of the boot will bring. */
    private readonly isExpected: (key: string) => boolean = () => false,
  ) {}

  missingDependencies(): Diagnostic[] {
    const refused = this.fronds
      .filter((frond) => !frond.isExtended())
      .flatMap((frond) => {
        const scope = this.scopeOf(frond);

        return scope ? this.missingDependenciesIn(frond, scope) : [];
      });
    const keys = refused.map(({ key }) => key);

    return refused
      .filter(({ key }, at) => keys.indexOf(key) === at)
      .map(({ diagnostic }) => diagnostic);
  }

  cycles(): Diagnostic[] {
    const ofFronds = this.fronds.flatMap((frond) => {
      const scope = this.scopeOf(frond);

      return scope
        ? this.cyclesIn(scope).map((path) => this.cycleRefused(path, frond))
        : [];
    });

    return [
      ...this.cyclesIn(this.container).map((path) => this.cycleRefused(path)),
      ...ofFronds,
    ];
  }

  private scopeOf({ name }: Frond): Container | undefined {
    return this.container.has(`frond:${name}`)
      ? this.container.resolve<Container>(`frond:${name}`)
      : undefined;
  }

  private missingDependenciesIn(
    frond: Frond,
    scope: Container,
  ): { key: string; diagnostic: Diagnostic }[] {
    const classesOf = ({ providers, presenters, collectors }: Frond) => [
      ...providers,
      ...presenters,
      ...collectors,
    ];
    const classes = [
      ...frond.handlers,
      ...classesOf(frond),
      ...(frond.parent ? classesOf(frond.parent) : []),
    ];

    return classes.flatMap((asking) =>
      asking.deps
        .filter((asked) => !this.isRegistered(asked, scope))
        .map((asked) => ({
          key: `${asking.ctor.name}→${asked}`,
          diagnostic: this.refusalOf(asking, asked, frond),
        })),
    );
  }

  private isRegistered(key: string, scope: Container): boolean {
    return (
      scope.has(key) ||
      this.isExpected(key) ||
      FrondPorts.HOST_PORTS.has(key) ||
      this.remotes?.servesFacade(key) === true
    );
  }

  private refusalOf(
    { ctor, filePath }: Subject,
    asked: string,
    frond: Frond,
  ): Diagnostic {
    const subject = {
      severity: 'blocking' as const,
      frond: frond.name,
      subject: ctor.name,
      filePath,
    };
    const across = this.fronds.findLast((one) => one.handlerNames.includes(asked));
    if (across) {
      return {
        ...subject,
        code: 'handler-of-another-frond',
        message:
          `${ctor.name} asks for ${asked}, a handler of the frond '${across.name}'. A handler is handed only inside its own ` +
          `frond: from another one, ask for its facade — Facade<${asked}> — which validates, runs the middlewares and ` +
          'crosses a process when the frond moves.',
      };
    }

    return {
      ...subject,
      code: 'dependency-unregistered',
      message: frond.declaresPort(asked)
        ? `${ctor.name} asks for ${asked}, a port nothing in the frond '${frond.name}' realizes. ${this.realizing(asked, frond)}`
        : `${ctor.name} asks for ${asked}, and nothing in the frond '${frond.name}' provides it. ${this.providing(asked, frond)}`,
    };
  }

  private realizing(port: string, { name }: Frond): string {
    if (!new FrondKey(name).isPackage())
      return `Write a class that extends ${port} in ${this.conventions.directoryOf(name, 'services')}.`;

    return `Extend it — mine: { extends: '${name}' } — and write a class that extends ${port} in fronds/mine/services/.`;
  }

  private providing(asked: string, { name }: Frond): string {
    const handler = new Key(asked).handler();
    if (handler)
      return `No frond this process loads serves ${handler}: load the one that does, or place it in processes:.`;
    if (asked.includes('<')) return 'Check the spelling of the type it asks for.';

    return `Add a class named ${asked} in ${this.conventions.directoryOf(name, 'services')}, or check the spelling.`;
  }

  private cyclesIn(scope: Container): string[][] {
    const registered = scope.dependencies();
    const dependencies = new Graph();
    for (const name of registered.keys()) dependencies.add(name);
    for (const [name, asked] of registered) {
      for (const key of asked)
        if (registered.has(key)) dependencies.connect(name, key, key);
    }

    return [...dependencies.cycles()];
  }

  private cycleRefused(path: readonly string[], frond?: Frond): Diagnostic {
    const [first, second] = path;
    const declared = frond?.classes.find(({ ctor }) => ctor.name === first);

    return {
      severity: 'blocking',
      code: 'dependency-cycle',
      frond: frond?.name,
      subject: first,
      filePath: declared?.filePath ?? frond?.source.path ?? '',
      message:
        path.length === 2
          ? `${first} asks for itself in its constructor, so it can never be built. Remove that parameter.`
          : `${path.join(' → ')}: each asks for the next in its constructor, so none of them can be built first. ` +
            `Remove ${second} from ${first}'s constructor, or one of the others.`,
    };
  }
}
