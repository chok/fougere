import type { Findings } from '../../Findings.js';
import { Key } from '../../wire/Key.js';
import { ambient } from '#ambient';
import type { Container } from '@fougere/container';
import { lowerFirst } from '@fougere/schema';
import type { Frond } from '../../descriptor/Frond.js';
import type { FrameMember, FrameWorld } from './FrameWorld.js';
import { TransactionFrame } from './TransactionFrame.js';

/** A `Transaction<[…]>` a constructor asks for, and the file asking. */
interface FrameAsked {
  key: string;
  filePath: string;
}

/** The frames the classes of a frond ask for, one per list of entities. */
export class Frames {
  constructor(
    private readonly world: FrameWorld,
    private readonly scope: Container,
    private readonly findings: Findings,
  ) {}

  register(asked: readonly FrameAsked[]): void {
    const keys = asked.map(({ key }) => key);
    const frames = asked.filter(({ key }, at) => keys.indexOf(key) === at && new Key(key).transacted());
    for (const one of frames) this.registerFrame(one);

    if (frames.length > 0 && ambient.degraded) {
      this.findings.push({
        severity: 'warning',
        code: 'async-context-missing',
        subject: 'Transaction',
        message: 'This runtime has no async context: transactions run one at a time, and one opened inside another times out. '
          + 'On a Worker, add "nodejs_compat" to compatibility_flags.',
      });
    }
  }

  private registerFrame(asked: FrameAsked): void {
    const names = new Key(asked.key).transacted()!;
    if (!this.isPossible(asked, names)) return;

    const members = names.map((name) => this.memberOf(name) ?? this.refuseUnknown(asked, name));
    if (!members.every((member) => member !== undefined)) return;

    for (const member of members) if (this.world.fronds.isRemote(member.frond)) this.refuseRemote(asked, member);

    const frame = new TransactionFrame(asked.key, members, this.world);
    this.world.log.info(frame.describe());
    this.scope.registerValue(asked.key, frame);
  }

  private isPossible(asked: FrameAsked, names: readonly string[]): boolean {
    if (!this.world.storageFactory) {
      this.refuse(asked, 'transaction-needs-storage', `Transaction<[${names.join(', ')}]> needs a storage, and this app has none.`);

      return false;
    }

    if (new Key(asked.key).subjects.length > 1) {
      this.refuse(asked, 'transaction-lists-a-class',
        `${asked.key} lists classes beside its entities, and a Transaction lists the entities its run() writes. `
        + 'A service writing them opens its own Transaction, or is handed what run() hands.');

      return false;
    }

    return true;
  }

  /** The entity as the opener sees it, else as the one frond declaring it does, else its whole table. */
  private memberOf(listed: string): FrameMember | undefined {
    const { opener, fronds, entityByName, frondOf } = this.world;
    const name = lowerFirst(listed);
    const own = this.viewIn(opener, name);
    if (own) return own;

    const views = fronds.filter((frond) => !frond.isRemote()).map((frond) => this.viewIn(frond, name)).filter((view) => view !== undefined);
    if (views.length === 1) return views[0];

    const table = entityByName.get(name);

    return table && { name, schema: table, frond: frondOf.get(name) ?? opener.name };
  }

  private viewIn(frond: Frond, name: string): FrameMember | undefined {
    const entity = frond.entity(name);

    return entity && { name, schema: entity.entityClass, frond: frond.name };
  }

  private refuseUnknown(asked: FrameAsked, name: string): undefined {
    this.refuse(asked, 'transaction-entity-unknown',
      `Transaction<[…${name}…]>: there is no entity named ${name}. It lists the entities its run() writes.`);
  }

  private refuseRemote(asked: FrameAsked, { name, frond }: FrameMember): void {
    this.refuse(asked, 'transaction-member-remote',
      `${name} belongs to the frond '${frond}', which runs in another process, so a Transaction cannot include it. `
      + 'Run that frond here, or split the work in two and link the halves with a fact.');
  }

  private refuse({ key, filePath }: FrameAsked, code: string, message: string): void {
    this.findings.push({ severity: 'blocking', filePath, subject: key, code, message });
  }
}
