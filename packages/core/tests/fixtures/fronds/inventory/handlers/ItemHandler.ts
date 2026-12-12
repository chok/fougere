import { Crud } from '../../../../../src/prefab/Crud.js';
import Item from '../entities/Item.js';

/** Handler that extends Crud<Item> — tests heritage clause parsing. */
export default class ItemHandler extends Crud<Item> {}
