import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const manifest = (path: string) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { dependencies } = manifest('../package.json');
const names = Object.keys(dependencies).filter((name) => !name.startsWith('@types/'));

it.each(names)('%s is an ES module, which a browser loads unbundled', (name) => {
  const { type, exports } = manifest(`../node_modules/${name}/package.json`);

  expect(type === 'module' || JSON.stringify(exports ?? {}).includes('"import"')).toBe(
    true,
  );
});
