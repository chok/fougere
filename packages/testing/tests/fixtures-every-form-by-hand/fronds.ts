import { Collect, crud, Crud, ErrorCode, frond, Present, Repository } from '@fougere/core';
import { entity, primary, text } from '@fougere/schema';

class Note extends entity({ id: primary(), title: text() }) {}
class NoteCard extends Note.pick('id', 'title') {}
class User extends entity({ id: primary(), email: text() }) {}
class Account extends entity({ id: primary() }) {}
class Ledger extends entity({ id: primary() }) {}

class NoteHandler extends Crud<Note> {
  async retitle(id: string, title: string) { return this.rows.update(id, { title }); }
  async read(_state: unknown, _limit: number, _on: boolean) { return 'read'; }
}
class UserHandler extends Crud<User> {}
class NoteRepository extends Repository<Note> {}
class Bank extends Repository<Account, Ledger> {}
class CurrentUser extends Collect<User> { collect() { return undefined; } }
class NotePresenter extends Present<Note> { shouted(notes: Note[]) { return notes.map((note) => note.title.toUpperCase()); } }

export default [
  frond('notes', {
    entities: [Note, User, Account, Ledger, { entity: NoteCard, name: 'noteCard' }],
    handlers: [
      crud(NoteHandler, Note, { operations: {
        retitle: { params: { id: [Note, 'id'], title: [Note, 'title'] }, output: Note, errors: [ErrorCode.NOT_FOUND], description: 'Gives it another title.' },
        read: { params: { state: 'State', limit: 'number', on: 'boolean' }, output: NoteCard },
      } }),
      crud(UserHandler, User),
    ],
    providers: [
      { ctor: NoteRepository, deps: ['Storage<Note>'] },
      { ctor: Bank, extends: 'Repository<Account, Ledger>', deps: ['Storage<Account>', 'Storage<Ledger>'] },
    ],
    collectors: [{ ctor: CurrentUser, collects: User, refuses: [ErrorCode.UNAUTHORIZED] }],
    presenters: [{ ctor: NotePresenter, presents: Note, fieldMeta: [{ name: 'shouted', returnType: 'string' }] }],
    seeds: [{ entityName: 'note', data: [] }],
  }),
];
