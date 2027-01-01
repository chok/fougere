import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Conventions } from '@fougere/core';
import { testsReachingCode } from '../src/index.js';

const frond = (name: string, path: string) => ({
  name,
  source: { path, package: `@fronds/${name}` },
});

function project(test: string): string {
  const root = mkdtempSync(join(tmpdir(), 'fougere-outside-'));
  mkdirSync(join(root, 'fronds', 'blog', 'entities'), { recursive: true });
  mkdirSync(join(root, 'fronds', 'blog', 'handlers'), { recursive: true });
  mkdirSync(join(root, 'tests'), { recursive: true });
  writeFileSync(
    join(root, 'fronds', 'blog', 'entities', 'Post.ts'),
    'export default class Post {}\n',
  );
  writeFileSync(
    join(root, 'fronds', 'blog', 'handlers', 'PostHandler.ts'),
    'export default class PostHandler {}\n',
  );
  writeFileSync(join(root, 'tests', 'publish.test.ts'), test);

  return root;
}

const found = (root: string) =>
  testsReachingCode(
    root,
    [frond('blog', join(root, 'fronds', 'blog'))],
    new Conventions(),
  );

describe('a test outside the fronds sees the app from outside', () => {
  it('is refused a handler, by a relative path or by name', async () => {
    const root = project(
      "import PostHandler from '../fronds/blog/handlers/PostHandler.js';\n" +
        "import Same from '@fronds/blog/handlers/PostHandler.js';\n",
    );
    try {
      const reached = await found(root);

      expect(reached.map((one) => one.specifier)).toEqual([
        '../fronds/blog/handlers/PostHandler.js',
        '@fronds/blog/handlers/PostHandler.js',
      ]);
      expect(reached[0]?.message).toContain("call it with `app.call('address.op')`");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('may import an entity and the facade', async () => {
    const root = project(
      "import Post from '../fronds/blog/entities/Post.js';\n" +
        "import { post } from '@fronds/facade';\n",
    );
    try {
      expect(await found(root)).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
