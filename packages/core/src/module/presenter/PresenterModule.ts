import type { InstalledFrond } from '../../boot/InstalledFrond.js';
import { Module } from '../../boot/Module.js';
import type { Presentation } from '../../dispatch/Presentation.js';
import { Key } from '../../wire/Key.js';
import { PresentedFields } from './PresentedFields.js';
import { PresenterChain } from './PresenterChain.js';

/** `Present<Post>`: the fields a class computes, added between a handler's answer and what its caller reads. */
export class PresenterModule extends Module {
  static override readonly keeps = 'presenter';

  /** Each presenter under its own name; its port is bound with the providers. */
  override prepare(installed: InstalledFrond): void {
    const { presenters } = installed.frond;

    for (const presenter of presenters)
      installed.registerClass(presenter.ctor.name, presenter);
    installed.sayRegistered(
      'presenter',
      presenters.map((presenter) => presenter.entityName),
    );
  }

  /** Each entity's chain in the app's container, resolved on first access. */
  override provide({ frond, scope }: InstalledFrond): void {
    const { container, findings } = this.assembly;

    for (const presenter of frond.presenters)
      findings.push(...new PresentedFields(frond, presenter).refusals);
    for (const { name } of frond.entities.filter((entity) =>
      frond.presenters.some((presenter) => presenter.entityName === entity.name),
    )) {
      const key = Key.present(name);
      let presenter: Record<PropertyKey, unknown> | undefined;
      container.registerValue(
        key,
        new Proxy(
          {},
          {
            get: (_, member) =>
              (presenter ??= scope.resolve<Record<PropertyKey, unknown>>(key))[member],
          },
        ),
      );
    }
  }

  override presents(
    { frond, scope }: InstalledFrond,
    address: string,
  ): Presentation | undefined {
    const presenter = frond.presenters.findLast(
      ({ entityName }) => entityName === address,
    );

    return (
      presenter &&
      new PresenterChain(
        address,
        new PresentedFields(frond, presenter).all,
        scope,
        this.assembly.hiding,
      )
    );
  }
}
