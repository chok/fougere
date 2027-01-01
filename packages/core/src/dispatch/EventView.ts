import { Logger } from '../builtin/Logger.js';
import { WITHOUT_GLOBAL_INSTALL } from '../command.js';
import type { SchemaView } from '@fougere/schema';
import type { InvocationContext } from '../wire/InvocationContext.js';
import { InputView } from './InputView.js';

/** An event as its listener reads it: a field its copy does not declare is left out and said once, the rest judged as what code writes. */
export class EventView extends InputView {
  /** An event is announced by code, which writes what no caller may. */
  protected override readonly isWrittenByCode = true;

  private readonly alreadyWarned = new Set<string>();

  /** `subject` names the listener, ex: `postPublished → index.reindex`. */
  constructor(
    private readonly event: SchemaView,
    private readonly subject: string,
    private readonly log: Logger,
  ) {
    super(event);
  }

  override judge(invocation: InvocationContext): InvocationContext {
    const { input } = invocation;
    if (typeof input !== 'object' || input === null || Array.isArray(input))
      return super.judge(invocation);

    const fields = this.event.getFields();
    const announced = Object.entries(input);
    const known = announced.filter(([name]) => Object.hasOwn(fields, name));
    if (known.length < announced.length)
      this.warnLeftOut(
        announced.map(([name]) => name).filter((name) => !Object.hasOwn(fields, name)),
      );

    return super.judge({ ...invocation, input: Object.fromEntries(known) });
  }

  private warnLeftOut(names: readonly string[]): void {
    const leftOut = names.filter((name) => !this.alreadyWarned.has(name));
    if (leftOut.length === 0) return;

    for (const name of leftOut) this.alreadyWarned.add(name);
    this.log.warn(
      `${this.subject} — left out ${leftOut.map((name) => `'${name}'`).join(', ')}, which this copy of the event does not declare. ` +
        `If the sender added it, re-run \`fougere sync\` to read it. ${WITHOUT_GLOBAL_INSTALL}`,
    );
  }
}
