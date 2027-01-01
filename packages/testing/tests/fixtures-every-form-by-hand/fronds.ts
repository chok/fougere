import {
  Collect,
  crud,
  Crud,
  Event,
  frond,
  InvocationContext,
  ListOptions,
  ListResult,
  NotFoundError,
  Page,
  Present,
  Repository,
  State,
  UnauthorizedError,
} from '@fougere/core';
import {
  Create,
  entity,
  oneOf,
  optional,
  primary,
  Primary,
  text,
  Update,
} from '@fougere/schema';

class Note extends entity({ id: primary(), title: text() }) {}
class NoteCard extends Note.pick('id', 'title') {}
class User extends entity({ id: primary(), email: text() }) {}
class Account extends entity({ id: primary() }) {}
class Ledger extends entity({ id: primary() }) {}

class NoteHandler extends Crud<Note> {
  async retitle(id: string, title: string) {
    return this.repository.update(id, { title });
  }
  async read(_state: unknown, _limit: number, _on: boolean) {
    return 'read';
  }
}
class UserHandler extends Crud<User> {}
class NoteKept extends entity({ title: text() }) {}
/** One operation per type a hand may write. */
class FormHandler {
  async creates(input: unknown) {
    return input;
  }
  async changes(_id: string, input: unknown) {
    return input;
  }
  async designated(_id: string) {
    return undefined;
  }
  async listed(_options: unknown) {
    return [];
  }
  async paged() {
    return { items: [] };
  }
  async noted(_input: unknown) {
    return 'noted';
  }
  async listSorted(_sort: string, _only: string[]) {
    return 'sorted';
  }
  async context(_context: unknown) {}
  async heard(_event: unknown) {}
  async finished(event: unknown) {
    return event;
  }
}
class NoteRepository extends Repository<Note> {}
/** One per entity it is asked for. */
class Recent<T> {
  constructor(readonly repository: Repository<T>) {}
}
class RecentHandler {
  constructor(
    readonly notes: Recent<NoteCard>,
    readonly users: Recent<User>,
  ) {}
  async countRecent() {
    return 0;
  }
}
class Bank extends Repository<Account, Ledger> {}
class CurrentUser extends Collect<User> {
  collect() {
    return undefined;
  }
}
class NotePresenter extends Present<Note> {
  shouted(notes: Note[]) {
    return notes.map((note) => note.title.toUpperCase());
  }
}

export default [
  frond('notes', {
    entities: [
      Note,
      User,
      Account,
      Ledger,
      NoteKept,
      { entity: NoteCard, name: 'noteCard' },
    ],
    handlers: [
      crud(NoteHandler, Note, {
        operations: {
          retitle: {
            params: { id: [Note, 'id'], title: [Note, 'title'] },
            output: Note,
            errors: [NotFoundError],
            description: 'Gives it another title.',
          },
          read: {
            params: { state: State, limit: 'number', on: 'boolean' },
            output: NoteCard,
          },
        },
      }),
      crud(UserHandler, User),
      {
        ctor: RecentHandler,
        deps: [['Recent', NoteCard], 'Recent<User>'],
        operations: { countRecent: { params: {}, output: 'number' } },
      },
      {
        ctor: FormHandler,
        operations: {
          creates: { params: { input: Create(User) }, output: User },
          changes: {
            params: { id: Primary(NoteCard), input: Update(Note) },
            output: Note,
          },
          designated: {
            params: { id: Primary(Note) },
            output: { type: Note, optional: true },
          },
          listed: {
            params: { options: { type: ListOptions, optional: true } },
            output: ListResult(Note),
          },
          paged: { params: {}, output: Page(NoteCard) },
          noted: {
            params: { input: entity({ to: text(), tone: optional(text()) }) },
            output: 'string',
          },
          listSorted: {
            params: { sort: oneOf('date', 'title'), only: ['string'] },
            output: 'string',
          },
          context: { params: { context: InvocationContext } },
          heard: { params: { event: Event(NoteKept) } },
        },
      },
    ],
    providers: [
      { ctor: NoteRepository, deps: ['Storage<Note>'] },
      { ctor: Recent, generics: ['T'], deps: [['Repository', 'T']] },
      {
        ctor: Bank,
        extends: [Repository, Account, Ledger],
        deps: ['Storage<Account>', 'Storage<Ledger>'],
      },
    ],
    collectors: [
      {
        ctor: CurrentUser,
        extends: [Collect, User],
        errors: { missing: [UnauthorizedError] },
      },
    ],
    presenters: [
      {
        ctor: NotePresenter,
        extends: [Present, Note],
        fieldMeta: [{ name: 'shouted', output: 'string' }],
      },
    ],
    seeds: [{ entityName: 'note', data: [] }],
  }),
];
