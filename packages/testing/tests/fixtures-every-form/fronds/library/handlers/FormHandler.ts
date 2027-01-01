import type {
  InvocationContext,
  ListOptions,
  ListResult,
  Page,
  Repository,
  State,
} from '@fougere/core';
import type { Create, Primary, Update } from '@fougere/schema';
import Book from '../entities/Book.js';
import BookCard from '../entities/BookCard.js';
import BookLabel from '../entities/BookLabel.js';
import Reader from '../entities/Reader.js';

type CurrentReader = Reader | undefined;
type Draft = Create<Book>;

/** One operation per form of a signature: what it takes, then what it answers. */
export default class FormHandler {
  constructor(private books: Repository<Book>) {}

  async text(title: string): Promise<string> {
    return title;
  }
  async counted(amount: number): Promise<number> {
    return amount;
  }
  async flagged(on: boolean): Promise<boolean> {
    return on;
  }
  async optional(title?: string): Promise<void> {
    void title;
  }
  async defaulted(limit: number = 10): Promise<void> {
    void limit;
  }
  async nullable(title: string | null): Promise<void> {
    void title;
  }
  async designated(id: Primary<Book>): Promise<Book | undefined> {
    return this.books.findById(id);
  }
  async indexed(id: Book['id']): Promise<Book | undefined> {
    return this.books.findById(id);
  }
  async borrowed(title: Book['title'], pages: Book['pages']): Promise<void> {
    void title;
    void pages;
  }
  async retitle(id: Primary<Book>, title: Book['title']): Promise<Book> {
    return this.books.update(id, { title });
  }
  async creates(input: Create<Book>): Promise<Book> {
    return this.books.create(input);
  }
  async drafted(input: Draft): Promise<Book> {
    return this.books.create(input);
  }
  async changes(id: Primary<Book>, input: Update<Book>): Promise<Book> {
    return this.books.update(id, input);
  }
  async patches(id: Primary<Book>, input: Partial<Book>): Promise<Book> {
    return this.books.update(id, input);
  }
  async replaces(id: Primary<Book>, input: Book): Promise<Book> {
    return this.books.update(id, input);
  }
  async listed(options?: ListOptions): Promise<ListResult<Book>> {
    return this.books.list(options);
  }
  async paged(): Promise<Page<BookCard>> {
    return this.books.output(BookCard).list() as never;
  }
  async context(context: InvocationContext): Promise<void> {
    void context;
  }
  async state(state: State): Promise<void> {
    state.set('cart', []);
  }
  async required(reader: Reader): Promise<Reader> {
    return reader;
  }
  async maybe(reader?: Reader): Promise<Reader | null> {
    return reader ?? null;
  }
  async aliased(reader: CurrentReader): Promise<void> {
    void reader;
  }
  async many(): Promise<Book[]> {
    return this.books.findAllBy({});
  }
  async viewed(id: Primary<Book>): Promise<BookCard | undefined> {
    return this.books.findById(id);
  }
  async picked(input: Pick<Book, 'title' | 'pages'>): Promise<void> {
    void input;
  }
  async omitted(input: Omit<Book, 'note'>): Promise<void> {
    void input;
  }
  async inferred(id: Primary<Book>, depth = 1) {
    void depth;

    return this.books.findById(id);
  }
  async renamed(): Promise<BookLabel[]> {
    return [];
  }
  /** Said by the source. */
  async described(): Promise<void> {}
  plain(): Promise<void> {
    return Promise.resolve();
  }
  protected hidden(): void {}
  private kept(): void {}
}
