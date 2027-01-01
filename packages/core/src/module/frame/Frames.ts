import type { SourceRouting } from '../../extension/SourceRouting.js';
import type { StorageFactory } from '../../storage/StorageFactory.js';
import type { Findings } from '../../Findings.js';
import type { Fronds } from '../../descriptor/Fronds.js';
import type { Logger } from '../../builtin/Logger.js';
import type { Storage } from '../../storage/Storage.js';
import { Key } from '../../wire/Key.js';
import type { Container } from '@fougere/container';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import type { Frond } from '../../descriptor/Frond.js';
import { TransactionFrame, type FrameMember } from './TransactionFrame.js';

/** A `Transaction<[…]>` a constructor asks for, and the file asking. */
interface FrameAsked {
  key: string;
  filePath: string;
}

/** The frond whose classes ask, and where it is installed. */
export interface FrameWorld {
  opener: Frond;
  fronds: Fronds;
  entityByName: ReadonlyMap<string, SchemaView>;
  frondOf: ReadonlyMap<string, string>;
  options: SourceRouting & { storageFactory?: StorageFactory };
  findings: Findings;
  /** Whether what runs now can be told, which a write needs to find its transaction. */
  hasAsyncContext: boolean;
  /** An entity's rows as the frond named hands them out. */
  rowsOf(frond: string, entity: string, schema: SchemaView): Storage;
  log: Logger;
}

/** The frames the classes of a frond ask for, one per list of entities. */
export class Frames {
  constructor(
    private readonly world: FrameWorld,
    private readonly scope: Container,
  ) {}

  register(asked: readonly FrameAsked[]): void {
    const keys = asked.map(({ key }) => key);
    const frames = asked.filter(
      ({ key }, at) => keys.indexOf(key) === at && new Key(key).transacted(),
    );
    for (const one of frames) this.registerFrame(one);
  }

  private registerFrame(asked: FrameAsked): void {
    const names = new Key(asked.key).transacted()!;
    if (!this.isPossible(asked, names)) return;

    const members = names.map(
      (name) => this.memberOf(name) ?? this.refuseUnknown(asked, name),
    );
    if (!members.every((member) => member !== undefined)) return;

    for (const member of members)
      if (this.world.fronds.isRemote(member.frond)) this.refuseRemote(asked, member);

    const frame = new TransactionFrame(
      asked.key,
      members,
      this.world.options,
      this.world.log,
    );
    this.world.log.info(frame.describe());
    this.scope.registerValue(asked.key, frame);
  }

  private isPossible(asked: FrameAsked, names: readonly string[]): boolean {
    if (!this.world.hasAsyncContext) {
      this.refuse(
        asked,
        'transaction-without-async-context',
        'This runtime has no async context, so a write cannot tell which Transaction it belongs to. ' +
          'On a Worker, add "nodejs_compat" to compatibility_flags.',
      );

      return false;
    }

    if (!this.world.options.storageFactory) {
      this.refuse(
        asked,
        'transaction-needs-storage',
        `Transaction<[${names.join(', ')}]> needs a storage, and this app has none.`,
      );

      return false;
    }

    if (new Key(asked.key).subjects.length > 1) {
      this.refuse(
        asked,
        'transaction-lists-a-class',
        `${asked.key} lists classes beside its entities, and a Transaction lists the entities its run() writes. ` +
          'A service writing them opens its own Transaction, or is handed what run() hands.',
      );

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

    const views = fronds
      .filter((frond) => !frond.isRemote())
      .map((frond) => this.viewIn(frond, name))
      .filter((view) => view !== undefined);
    if (views.length === 1) return views[0];

    const table = entityByName.get(name);

    return table && this.member(frondOf.get(name) ?? opener.name, name, table);
  }

  private viewIn(frond: Frond, name: string): FrameMember | undefined {
    const entity = frond.entity(name);

    return entity && this.member(frond.name, name, entity.entityClass);
  }

  private member(frond: string, name: string, schema: SchemaView): FrameMember {
    return { name, frond, rows: () => this.world.rowsOf(frond, name, schema) };
  }

  private refuseUnknown(asked: FrameAsked, name: string): undefined {
    this.refuse(
      asked,
      'transaction-entity-unknown',
      `Transaction<[…${name}…]>: there is no entity named ${name}. It lists the entities its run() writes.`,
    );
  }

  private refuseRemote(asked: FrameAsked, { name, frond }: FrameMember): void {
    this.refuse(
      asked,
      'transaction-member-remote',
      `${name} belongs to the frond '${frond}', which runs in another process, so a Transaction cannot include it. ` +
        'Run that frond here, or split the work in two and link the halves with an event.',
    );
  }

  private refuse({ key, filePath }: FrameAsked, code: string, message: string): void {
    this.world.findings.push({
      severity: 'blocking',
      filePath,
      subject: key,
      code,
      message,
    });
  }
}
