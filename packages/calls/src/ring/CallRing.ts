import {
  FougereError,
  listens,
  RPC_ADDRESS,
  validationErrorsOf,
  type App,
  type Call,
  type CallRecord,
  type DispatchTransition,
} from '@fougere/core';
import { dotted } from '@fougere/schema';
import { ProjectStack } from '../ProjectStack.js';
import { Ring } from './Ring.js';

/** Every call this process dispatched, its beginning and its end being one entry. */
export class CallRing extends Ring<CallRecord> {
  private readonly records = new WeakMap<Call, CallRecord>();

  private readonly startedAt = new WeakMap<Call, number>();

  private lastId = 0;

  private readonly frondAt: ReadonlyMap<string, string>;

  constructor(
    private readonly app: App,
    max = 500,
  ) {
    super(max);
    this.frondAt = new Map(
      app.fronds.flatMap((frond) =>
        frond.handlers.map(({ address }) => [address, frond.name] as const),
      ),
    );
  }

  record({ stage, call, parent, routeKind, error, request }: DispatchTransition): void {
    if (call.address.address === RPC_ADDRESS) return;
    if (stage === 'received') return this.start(call, parent, request?.door);

    const record = this.records.get(call);
    if (!record) return;

    if (routeKind) record.route = routeKind;
    if (stage === 'completed') record.status = 'ok';
    if (stage === 'failed') this.refuse(record, error);
    if (stage === 'settled') {
      record.ms = Math.round((performance.now() - this.startedAt.get(call)!) * 10) / 10;
      this.move(record);
    }
  }

  /** Which entry a call is, `undefined` for a call of another app. */
  idOf(call: Call | undefined): number | undefined {
    return call && this.records.get(call)?.id;
  }

  /** One more statement it waited for. */
  addStatement(call: Call | undefined): void {
    const record = call && this.records.get(call);
    if (record) record.statements = (record.statements ?? 0) + 1;
  }

  private start(call: Call, parent: Call | undefined, door: string | undefined): void {
    const { address, operation, surface } = call.address;
    const { trace, caller } = call.invocation;
    const frond = this.frondAt.get(address);
    const served = this.app.operationsFor(address, surface)?.get(operation);
    const parentId = this.idOf(parent);

    this.startedAt.set(call, performance.now());
    this.records.set(
      call,
      this.add({
        id: ++this.lastId,
        ...(parentId !== undefined && { parent: parentId }),
        ...(frond !== undefined && { frond }),
        address,
        operation,
        ...(surface !== undefined && { surface }),
        ...(trace !== undefined && { trace }),
        ...(caller !== undefined && { caller }),
        ...(parentId === undefined && door !== undefined && { door }),
        ...(served && listens(served) && { isAnnounced: true }),
        startedAt: performance.timeOrigin + performance.now(),
        status: 'running',
      }),
    );
  }

  private refuse(record: CallRecord, thrown: unknown): void {
    const refusal = FougereError.from(thrown);
    const isRefusal = refusal.isRefusal();
    record.status = isRefusal ? 'refused' : 'failed';
    const fields = (validationErrorsOf(thrown) ?? []).map(({ path, message }) => ({
      path: dotted(path),
      message,
    }));
    const at = isRefusal ? undefined : new ProjectStack(refusal).place();
    record.refusal = {
      code: refusal.code === 'INTERNAL_ERROR' ? refusal.name : refusal.code,
      message: refusal.message,
      trackingId: refusal.trackingId,
      ...(fields.length > 0 && { fields }),
      ...(at !== undefined && { at }),
    };
  }
}
