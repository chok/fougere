import type { OpenFrame } from '../../slots.js';
import type { Storage } from '../../storage/Storage.js';
import type { FrameMember } from './FrameWorld.js';

/** The rows of one run of a `Transaction`: what it hands, and the whole tables a deletion inside it goes through. */
export class FrameRows implements OpenFrame {
  private readonly rows: Storage[];

  private readonly tableRows = new Map<string, Storage>();

  constructor(
    readonly key: string,
    members: readonly FrameMember[],
    private readonly tables: ReadonlyMap<string, FrameMember>,
    private readonly open: (member: FrameMember) => Storage,
  ) {
    this.rows = members.map(open);
  }

  /** One storage per entity listed, in the order they are listed. */
  handed(): readonly Storage[] {
    return this.rows;
  }

  rowsOf(entity: string): Storage | undefined {
    const table = this.tables.get(entity);
    if (!table) return undefined;

    const rows = this.tableRows.get(entity) ?? this.open(table);
    this.tableRows.set(entity, rows);

    return rows;
  }
}
