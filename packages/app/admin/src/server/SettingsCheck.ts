import { BootError, type App, type Reason } from '@fougere/core';
import type { ResourceSettings } from '../resource/ResourceSettings.js';
import type { Admin } from './Admin.js';

/** The words a project changes, against what its app serves: a name nothing answers to would change nothing, in silence. */
export class SettingsCheck {
  constructor(
    private readonly app: App,
    private readonly admin: Admin,
  ) {}

  /** `undefined` when no class says who enters, which the boot refuses in its own words. */
  static in(app: App, extended: string): SettingsCheck | undefined {
    const name = app.fronds.find((frond) => frond.extends === extended)?.name;
    const scope =
      name === undefined
        ? undefined
        : app.container.resolve<App['container']>(`frond:${name}`);

    return scope?.has('Admin')
      ? new SettingsCheck(app, scope.resolve<Admin>('Admin'))
      : undefined;
  }

  refuse(): void {
    const reasons = Object.entries(this.admin.resources).flatMap(([address, settings]) =>
      this.reasonsAt(address, settings),
    );
    if (reasons.length > 0) throw new BootError(reasons);
  }

  private reasonsAt(
    address: string,
    { fields = {}, operations = {} }: ResourceSettings,
  ): Reason[] {
    const served = this.app.operationsFor(address, this.admin.surface);
    if (!served)
      return Object.keys(this.app.remotes).length > 0
        ? []
        : [this.unknown(address, 'resource', this.addresses())];
    const known = [...served.values()]
      .flatMap(({ input, output }) => [input, output])
      .flatMap((schema) => Object.keys(schema?.getFields() ?? {}));

    return [
      ...this.unknownAmong(address, 'field', Object.keys(fields), new Set(known)),
      ...this.unknownAmong(
        address,
        'operation',
        Object.keys(operations),
        new Set(served.keys()),
      ),
    ];
  }

  private unknownAmong(
    address: string,
    kind: string,
    names: readonly string[],
    known: ReadonlySet<string>,
  ): Reason[] {
    return names
      .filter((name) => !known.has(name))
      .map((name) => this.unknown(`${address}.${name}`, kind, [...known]));
  }

  private unknown(path: string, kind: string, known: readonly string[]): Reason {
    return {
      code: 'admin-name-unknown',
      subject: `${this.admin.constructor.name}.resources`,
      message: `'${path}' names no ${kind} of this app. It has: ${known.join(', ')}.`,
    };
  }

  private addresses(): string[] {
    const addresses = this.app.fronds
      .filter((frond) => !frond.fromExtension)
      .flatMap(({ handlers }) => handlers.map(({ address }) => address));

    return [...new Set(addresses)].filter((address) => address !== 'admin');
  }
}
