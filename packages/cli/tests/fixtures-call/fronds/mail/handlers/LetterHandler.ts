import { Crud } from '@fougere/core';
import type Letter from '../entities/Letter.js';

export default class LetterHandler extends Crud<Letter> {
  async slow(): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 1_500));

    return 'done';
  }
}
