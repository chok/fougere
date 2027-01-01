import { Collect, type InvocationContext, UnauthorizedError } from '@fougere/core';
import Reader from '../entities/Reader.js';

export default class ReaderCollector extends Collect<Reader> {
  collect(context: InvocationContext): Reader | undefined {
    return context.state.reader as Reader | undefined;
  }
  missing(): never {
    throw new UnauthorizedError('who reads?');
  }
}
