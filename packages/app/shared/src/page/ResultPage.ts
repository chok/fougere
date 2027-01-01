interface Envelope<Row> {
  items?: Row[];
  total?: number;
  hasMore?: boolean;
  endCursor?: string;
}

/** What a read answered, as rows and what is known of the rest, whether it came as a list or as a page. */
export class ResultPage<Row> {
  readonly items: Row[];
  readonly total?: number;
  readonly hasMore?: boolean;
  readonly endCursor?: string;

  constructor(answer: unknown) {
    const { items, total, hasMore, endCursor } = (
      Array.isArray(answer) ? { items: answer } : (answer ?? {})
    ) as Envelope<Row>;
    this.items = Array.isArray(items) ? items : [];
    this.total = total;
    this.hasMore = hasMore;
    this.endCursor = endCursor;
  }
}
