import { Crud } from '@fougere/core';
import Note from '../entities/Note.js';

/** The shape the scaffold ships: everything inherited, nothing declared. */
export default class NoteHandler extends Crud<Note> {}
