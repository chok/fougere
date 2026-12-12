import { entity, primary, text } from '@fougere/schema';
import { crud, Crud, frond } from '@fougere/core';

export class Note extends entity({ id: primary(), title: text() }) {}
class NoteHandler extends Crud<Note> {}

export const SEEDED = ['one', 'two', 'three', 'four', 'five'];

export const notes = frond('notes', {
  entities: [Note],
  handlers: [crud(NoteHandler, Note)],
  seeds: [{ entityName: 'note', data: SEEDED.map((title) => ({ title })) }],
});
