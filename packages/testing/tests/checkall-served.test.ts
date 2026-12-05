import { join } from 'node:path';
import { checkAll, testApp } from '../src/index.js';

checkAll(await testApp({ root: join(import.meta.dirname, 'fixtures-served') }));
