import type { FougereError } from '@fougere/error';
import type { DispatchLifecycle } from '../dispatch/DispatchLifecycle.js';
import type { DoorRequest } from '../wire/DoorRequest.js';
import { DoorExecution } from './DoorExecution.js';

/** What a door's calls answered, or the refusal it is to say instead — already fit for its caller. */
export type DoorOutcome = { answered: unknown } | { refused: FougereError };

/**
 * A way in, as the package that brings it writes it.
 *
 * Documented: [surfaces](https://fougere.dev/docs/serve/rest-graphql).
 */
export interface Door<Received, Decoded, Answer> {
  /** The package's word for it — `rest`, `graphql` — which core never reads but to say where. */
  readonly name: string;
  /** Its caller is the operator, so a refusal reaches it whole. */
  readonly trusted?: boolean;
  /** The one address it answers for, when it answers for one. */
  readonly address?: string;
  /**
   * What it carries a caller's state in.
   * Ex: `http`.
   */
  readonly carries?: string;
  carrier?(received: Received): unknown;
  /** What arrived, made into what the calls need — within `maxBodyBytes`, whatever the door. */
  decode(received: Received): Promise<Decoded>;
  /** The calls a request makes — one, or several for a document that asks for several things. */
  run(decoded: Decoded): Promise<unknown>;
  /** The outcome in the door's own shape — a status, an `errors` list, a frame — beside what arrived. */
  encode(outcome: DoorOutcome, received: Received, carrier?: unknown): Answer;
}

/** Running one request through a door — `app.answer`, or `answerAt` for a host holding no app. */
export type Answering = <Received, Decoded, Answer>(
  door: Door<Received, Decoded, Answer>,
  received: Received,
) => Promise<Answer>;

/** A door middleware as the cycle runs it: the door it stands at, and its `around`. */
export interface DoorAround {
  door: string;
  /** `refused` turns a failure into the door's answer — what a wrapper at the door is handed instead of a throw. */
  around(
    received: unknown,
    next: () => Promise<unknown>,
    refused: (failure: unknown) => unknown,
  ): Promise<unknown>;
}

/** What a caller keeps, for one request: read as it arrives, written before it is answered. */
export interface DoorState {
  read(): Promise<void>;
  write(): Promise<void>;
}

/** What reads and writes what callers keep, `carrier` being where a door carries it. */
export interface DoorKeeping {
  stateOf(
    request: DoorRequest,
    carrier: unknown,
    carriedOver: string | undefined,
  ): DoorState;
}

/** What the cycle needs of the app: where a request is entered, who watches it, who stands around it. */
export interface DoorCycle {
  enterRequest<R>(request: DoorRequest, fn: () => Promise<R>): Promise<R>;
  lifecycle: Pick<DispatchLifecycle, 'publish' | 'observed'>;
  /** The door middlewares the frond of an address declared, outermost first. */
  middlewaresAt?(address: string): readonly DoorAround[];
  /** What a caller keeps between two requests, absent when nothing is declared. */
  keeping?: DoorKeeping;
}

const UNWATCHED: DoorCycle = {
  enterRequest: (_request, fn) => fn(),
  lifecycle: { publish: () => {}, observed: () => false },
};

/** Answers one request through a door, for a host that holds no app; an app answers with `app.answer`. */
export async function answerAt<Received, Decoded, Answer>(
  door: Door<Received, Decoded, Answer>,
  received: Received,
  cycle: DoorCycle = UNWATCHED,
): Promise<Answer> {
  return new DoorExecution(door, received, cycle).run();
}
