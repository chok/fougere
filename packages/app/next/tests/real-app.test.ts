/** A real app, built and started by Next as a user does it. */
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const PACKAGE = join(import.meta.dirname, '..');
const NEXT = realpathSync(join(PACKAGE, 'node_modules/next'));
/** As an install leaves them, React being the one Next was given. */
const INSTALLED = {
  '@fougere/next': PACKAGE,
  '@fougere/core': join(PACKAGE, 'node_modules/@fougere/core'),
  '@fougere/schema': join(PACKAGE, '../../schema'),
  next: NEXT,
  react: join(NEXT, '../react'),
  'react-dom': join(NEXT, '../react-dom'),
};
const FILES = {
  'package.json': '{ "private": true, "type": "module" }',
  'tsconfig.json':
    '{ "compilerOptions": { "jsx": "react-jsx", "module": "esnext", "moduleResolution": "bundler", "target": "es2022", "strict": true, "skipLibCheck": true, "noEmit": true, "allowJs": true } }',
  'next.config.mjs':
    "import { withFougere } from '@fougere/next/config';\nexport default withFougere({ cacheComponents: true, partialPrefetching: true, typescript: { ignoreBuildErrors: true } });\n",
  'fronds/blog/entities/Post.ts':
    "import { entity, primary, text } from '@fougere/schema';\nexport default class Post extends entity({ id: primary(), title: text() }) {}\n",
  'fronds/blog/handlers/PostHandler.ts':
    "import { Crud } from '@fougere/core';\nimport type Post from '../entities/Post.js';\nexport default class PostHandler extends Crud<Post> { async read(): Promise<string> { return 'read for you'; } }\n",
  'app/layout.tsx':
    'export default function Layout({ children }: { children: React.ReactNode }) { return <html><body>{children}</body></html>; }\n',
  'app/page.tsx':
    "import { Suspense } from 'react';\nimport { invoke } from '@fougere/next';\nasync function Read() { return <b>{await invoke<string>({ address: 'post', op: 'read' })}</b>; }\nexport default function Page() { return <Suspense fallback=\"wait\"><Read /></Suspense>; }\n",
  'app/new/page.tsx':
    "'use client';\nimport { Invocation } from '@fougere/core/contract';\nimport Post from '@fronds/blog/entities/Post.js';\nexport default function New() { return <i>{`${Post.name} ${JSON.stringify(Invocation.from({ params: { id: 1 } }).params)}`}</i>; }\n",
  'app/%5Ffougere/call/[[...surface]]/route.ts':
    "export { GET, POST } from '@fougere/next/route';\n",
};

let root: string;
let started: ChildProcess | undefined;

/** As a terminal has it, where vitest says it is a test. */
const environment = Object.fromEntries(
  Object.entries({ ...process.env, NEXT_TELEMETRY_DISABLED: '1' }).filter(
    ([name]) => name !== 'NODE_ENV',
  ),
) as NodeJS.ProcessEnv;
const next = (...words: string[]) =>
  spawn(process.execPath, [join(NEXT, 'dist/bin/next'), ...words], {
    cwd: root,
    env: environment,
  });
const freePort = async () => {
  const probe = createServer().listen(0);
  await once(probe, 'listening');
  const { port } = probe.address() as AddressInfo;
  await new Promise((resolve) => {
    probe.close(resolve);
  });

  return port;
};

beforeAll(() => {
  root = realpathSync(mkdtempSync(join(import.meta.dirname, '.app-')));
  for (const [file, text] of Object.entries(FILES)) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  mkdirSync(join(root, 'node_modules/@fougere'), { recursive: true });
  for (const [name, directory] of Object.entries(INSTALLED))
    symlinkSync(directory, join(root, 'node_modules', name));
});
afterAll(() => {
  started?.kill();
  rmSync(root, { recursive: true, force: true });
});

describe('a page of Next', () => {
  it('is built, and calls an operation for each visitor rather than once', async () => {
    let said = '';
    const build = next('build');
    build.stdout.on('data', (text) => {
      said += text;
    });
    build.stderr.on('data', (text) => {
      said += text;
    });
    const [code] = (await once(build, 'exit')) as [number];
    expect(code, said).toBe(0);

    const port = await freePort();
    let errors = '';
    const server = (started = next('start', '-p', String(port)));
    server.stderr.on('data', (text) => {
      errors += text;
    });
    await once(server.stdout, 'data');
    const page = await expect
      .poll(
        () =>
          fetch(`http://localhost:${port}/`).then(
            (answer) => answer.text(),
            () => '',
          ),
        { timeout: 15_000 },
      )
      .toContain('read for you')
      .then(() => 'answered');

    expect(page).toBe('answered');
    expect(readFileSync(join(root, '.next/server/app/index.html'), 'utf8')).not.toContain(
      'read for you',
    );
    expect(errors).not.toContain('while prerendering');
    expect(readFileSync(join(root, '.next/server/app/new.html'), 'utf8')).toContain(
      'Post {&quot;id&quot;:1}',
    );
  });

  it('carries to the browser the name of an entity, and every function a call needs', () => {
    const chunks = readdirSync(join(root, '.next/static/chunks'), {
      recursive: true,
      encoding: 'utf8',
    })
      .filter((file) => file.endsWith('.js'))
      .map((file) => readFileSync(join(root, '.next/static/chunks', file), 'utf8'))
      .join('\n');

    expect(chunks).toMatch(/defineProperty\(\w+,"name",\{value:"Post"\}\)/);
    expect(chunks).not.toMatch(/canonicalRecord|canonicalValue/);
  });
}, 90_000);
