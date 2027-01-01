import { Key } from '../wire/Key.js';
import { lowerFirst } from '@fougere/schema';
import { Collectors } from '../descriptor/Collectors.js';
import type { Frond } from '../descriptor/Frond.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { Fronds } from '../descriptor/Fronds.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import { OperationOverrides } from '../descriptor/OperationOverrides.js';
import type { Diagnostic } from '../diagnostic.js';
import type { Param } from '../wire/Param.js';

/** A subject declared in one frond and reached from another. */
export type Misplaced = Diagnostic & {
  frond: string;
  subject: string;
  /** What the subject reaches for, and where it actually lives. */
  dependsOn: { key: string; frond: string; kind: string };
};

/** Whether an app survives being split into processes: what each frond reaches in another without a facade. */
export class Splittability {
  private readonly registeredIn: ReadonlyMap<string, { frond: string; kind: string }>;

  private readonly collectorIn: ReadonlyMap<string, string>;

  constructor(private readonly fronds: Fronds) {
    this.registeredIn = new Map(
      fronds.flatMap((frond) =>
        [...frond.registrations()].map(
          ([key, kind]) => [key, { frond: frond.name, kind }] as const,
        ),
      ),
    );
    this.collectorIn = new Map(
      fronds.flatMap((frond) =>
        frond.collectors.map((collector) => [collector.typeName, frond.name] as const),
      ),
    );
  }

  static fromApp(app: { fronds: readonly FrondDescriptor[] }): Splittability {
    return new Splittability(Fronds.list(app.fronds));
  }

  violations(): Misplaced[] {
    return this.fronds.flatMap((frond) => [
      ...this.dependenciesAcross(frond),
      ...this.collectorsAcross(frond),
    ]);
  }

  /** The same verdict as an assertion, naming every rule that failed. */
  assert(): void {
    const violations = this.violations();
    if (violations.length === 0) return;

    const lines = violations.map(
      (one) =>
        `  [${one.code}] ${one.frond}/${one.subject}\n    ${one.message}\n    ${one.filePath}`,
    );
    throw new Error(
      `${violations.length} problem(s) would break this app once its fronds run in separate processes:\n${lines.join('\n')}`,
    );
  }

  private dependenciesAcross(frond: Frond): Misplaced[] {
    const visible = [frond, ...frond.ancestors].map((one) => one.name);

    return [...frond.handlers, ...frond.presenters, ...frond.collectors].flatMap(
      ({ ctor, deps, filePath }) =>
        deps.flatMap((key) => {
          const registered = this.registeredIn.get(key);
          if (!registered || visible.includes(registered.frond)) return [];

          return [
            {
              code: 'cross-frond-dependency',
              severity: 'warning' as const,
              frond: frond.name,
              subject: ctor.name,
              filePath,
              dependsOn: { key, ...registered },
              message:
                `${ctor.name} asks for ${key}, which belongs to the frond '${registered.frond}', so '${frond.name}' cannot see it. ` +
                `Move ${key} into '${frond.name}', or call '${registered.frond}' through its handler's facade.`,
            },
          ];
        }),
    );
  }

  /** A parameter read from the request though another frond has a collector for its type. */
  private collectorsAcross(frond: Frond): Misplaced[] {
    const collectors = new Collectors(frond);
    const overrides = new OperationOverrides(frond);

    return frond.handlers.flatMap((handler) =>
      [...handler.operations].flatMap(([operation, { signature }]) => {
        const boundNames =
          overrides
            .get(handler.address, operation)
            ?.binding?.map((entry) => entry.name) ?? [];

        return (signature?.params ?? [])
          .filter(
            (param) =>
              !boundNames.includes(param.name) &&
              !collectors.has(lowerFirst(param.type.name)),
          )
          .filter((param) => this.collectorIn.has(lowerFirst(param.type.name)))
          .map((param) => this.collectorAcross(frond, handler, operation, param));
      }),
    );
  }

  private collectorAcross(
    frond: Frond,
    { ctor, address, filePath }: HandlerEntry,
    operation: string,
    { name, type }: Param,
  ): Misplaced {
    const typeName = lowerFirst(type.name);
    const other = this.collectorIn.get(typeName)!;

    return {
      code: 'collector-in-another-frond',
      severity: 'warning',
      frond: frond.name,
      subject: `${ctor.name}.${operation}(${name})`,
      filePath,
      dependsOn: { key: Key.collect(typeName), frond: other, kind: 'collector' },
      message:
        `${ctor.name}.${operation} takes ${name} from the request, but the frond '${other}' has a ` +
        `${type.name} collector that '${frond.name}' cannot see.\n` +
        `  - To use that collector: move it into '${frond.name}'.\n` +
        `  - To keep the request: declare it in ${frond.name}/frond.config.ts:\n` +
        `      operations: { '${address}.${operation}': { binding: [{ name: '${name}', source: { kind: 'input' } }] } }`,
    };
  }
}
