import { beforeEach, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { testApp } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-platform');
const marks = () => ((globalThis as { platformMarks?: string[] }).platformMarks ??= []);

describe('what platform: gives each side, in a test', () => {
  beforeEach(() => { marks().length = 0; });

  it('is left out by default, so a run needs no service up', async () => {
    await using app = await testApp({ root, process: 'shelf' });

    expect(marks()).toEqual([]);
  });

  it('is mounted on each side when asked: the process its own, the app the config\'s', async () => {
    await using app = await testApp({ root, process: 'shelf', platform: true });

    expect(marks().sort()).toEqual(['app', 'shelf']);
  });
});
