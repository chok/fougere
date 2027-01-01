import Reader from '../entities/Reader.js';
import ReaderRepository from '../services/ReaderRepository.js';
import Shelf from '../lib/Shelf.js';

export default class ReaderHandler extends Shelf<Reader> {
  constructor(readers: ReaderRepository) {
    super(readers);
  }
}
