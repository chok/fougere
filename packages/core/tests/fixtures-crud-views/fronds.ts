import { Present, frond } from '../../src/index.js';
import Note from './fronds/shop/entities/Note.js';
import NoteHandler, { NoteCard } from './fronds/shop/handlers/NoteHandler.js';
import { op, crud } from '../contract.js';
import NotePresenter from './fronds/shop/services/NotePresenter.js';

export default [
  frond('shop', {
    entities: [Note],
    handlers: [
      crud(NoteHandler, Note, {
        operations: { cards: op({ output: NoteCard, cardinality: 'page' }) },
      }),
    ],
    presenters: [{ ctor: NotePresenter, extends: [Present, Note] }],
  }),
];
