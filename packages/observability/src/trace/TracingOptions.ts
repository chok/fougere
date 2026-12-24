export interface TracingOptions {
  /** A span of its own for every statement, beside the count every operation carries. */
  spanPerStatement?: boolean;
  /** What share of the operations that stay in this process are sent to a collector, `0` to `1`. */
  sample?: number;
  /** How far an operation's work goes, by `address.op` — the boot reads it off the model. */
  hopsOf?: (address: string, operation: string) => number;
}
