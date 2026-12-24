/** A receiver that listens, until it is closed. */
export interface RunningReceiver {
  port: number;
  close(): Promise<void>;
}
