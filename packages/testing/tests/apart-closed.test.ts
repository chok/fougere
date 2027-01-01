import { expect, it, vi } from 'vitest';
import { join } from 'node:path';
import { down, testApp } from '../src/index.js';

it('a split app that refuses to start leaves none of its processes behind', async () => {
  const root = join(import.meta.dirname, 'fixtures-apart');
  await expect(
    testApp({ root, split: true, faults: { 'price.nothing': down() } }),
  ).rejects.toThrow();

  await vi.waitFor(() => {
    expect(process.getActiveResourcesInfo()).not.toContain('TCPServerWrap');
  });
});
