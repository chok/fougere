import { ambient } from '../../slots.js';
import type { SourceRouting } from '../../extension/SourceRouting.js';
import type { TargetLock } from '../../extension/TargetLock.js';
import type { StorageFactory } from '../../storage/StorageFactory.js';
import { ProcessMarks } from './ProcessMarks.js';
import { TransactionMarks } from './TransactionMarks.js';

/** The marks each source of an app keeps, the way that source can. */
export class SourceMarks {
  private readonly bySource = new Map<string, TargetLock>();

  constructor(private readonly sources: SourceRouting) {}

  /** `undefined` where this process cannot reach the source by its name. */
  in(source: string): TargetLock | undefined {
    const known = this.bySource.get(source);
    if (known) return known;

    const factory = this.sources.factoryIn?.(source);
    if (!factory) return undefined;

    const marks = this.open(source, factory);
    this.bySource.set(source, marks);

    return marks;
  }

  private open(source: string, factory: StorageFactory): TargetLock {
    const { transacted, transacts } = this.sources;
    if (ambient.degraded || !transacted || !transacts?.(source)) return new ProcessMarks(factory);

    return new TransactionMarks((work) => transacted(source, work), factory);
  }
}
