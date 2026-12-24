/** Entities that hold, whose shape `checkAll` used to refuse: a unique field, a key not named `id`, an object, a name ending like another. */
import { join } from 'node:path';
import { checkAll, testApp } from '../src/index.js';

checkAll(await testApp({ root: join(import.meta.dirname, 'fixtures-checked') }));
