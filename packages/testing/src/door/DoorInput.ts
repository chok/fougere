/** One call, as a test writes it for every door: `id` names a row, `input` is the body. */
export interface DoorInput {
  id?: string;
  input?: Record<string, unknown>;
}
