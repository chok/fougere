/** Values cut into what one statement may bind. */
export class Slices {
  static cut<Value>(values: Value[], size: number): Value[][] {
    const count = Math.ceil(values.length / size);

    return Array.from({ length: count }, (_, at) =>
      values.slice(at * size, (at + 1) * size),
    );
  }

  /** Rows cut so that `width` values each stay under the limit. */
  static ofRows<Row>(rows: Row[], width: number, maxBindings: number): Row[][] {
    return Slices.cut(rows, Math.max(1, Math.floor(maxBindings / Math.max(1, width))));
  }
}
