/**
 * Demo: Entity → CRUD auto-generated, one server, both surfaces.
 *
 * AuthorHandler extends Crud and overrides create; PostHandler adds custom ops.
 * Zero SQL, zero services, zero resolvers — and now zero schema wiring: what this
 * app serves is declared in `fougere.config.ts`, and Hono mounts the facades.
 *
 * Hono hands a standard Web `Request`, so it uses `@fougere/app/web` exactly as the
 * Next, TanStack, React Router and SvelteKit demos do. It needs no adapter package.
 */
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { fougere } from '@fougere/app/web';
import { extendFougere, useFougereApp } from '@fougere/app';
import { generateRoutes } from '@fougere/adapter-rest';

extendFougere({ migrates: true });
const app = await useFougereApp();

// --- One server, both facades ---------------------------

const hono = new Hono();
hono.all('*', (c) => fougere(c.req.raw));

// The printed table below is the only reason this is called directly. `as never` is
// the same cast `@fougere/app/rest.ts:47` already carries: core's `App` and
// schema-rest's structural `AppLike` disagree on `HandlerEntry.ctor`, and a projection
// package is structurally typed on purpose so the two drifted. Not introduced here —
// only made visible, because this demo's typecheck now covers src/ and used not to.
const routes = generateRoutes(app as never);

const port = Number(process.env.PORT ?? 4000);
serve({ fetch: hono.fetch, port });
const url = `http://localhost:${port}`;

// --- Output -------------------------------------------

console.log(`
  Fougere — Single server demo (REST + GraphQL on Hono)

  GraphQL:  ${url}/graphql
  REST:     ${url}/api/{frond}/{plural}

  Same handlers, one server, zero duplication — and zero wiring: adapters in
  fougere.config.ts says what is served, the one line above only mounts the app.

  --- GraphQL -----------------------------------------

  POST ${url}/graphql
  mutation { createAuthor(input: { name: "Alice", email: "alice@fougere.dev" }) { id name email } }
  mutation { createPost(input: { authorId: "<id>", title: "Hello", body: "World" }) { id title } }

  # Paginated list — total is counted when count: true asks for it, as REST's ?count=true
  query { authors(pagination: { limit: 10, count: true }) { items { id name email } total hasMore } }
  query { posts(pagination: { limit: 5, page: 2, count: true }) { items { id title } total endCursor hasMore } }
  query { posts(pagination: { after: "<endCursor>", limit: 10 }) { items { id title } hasMore endCursor } }

  --- REST --------------------------------------------

  GET    ${url}/api/blog/authors
  GET    ${url}/api/blog/authors/:id
  POST   ${url}/api/blog/authors         { "name": "Alice", "email": "alice@fougere.dev" }
  GET    ${url}/api/blog/posts
  GET    ${url}/api/blog/posts?limit=10&page=2
  POST   ${url}/api/blog/posts           { "authorId": "<id>", "title": "Hello", "body": "World" }
  PATCH  ${url}/api/blog/posts/:id       { "title": "Updated" }
  DELETE ${url}/api/blog/posts/:id
  GET    ${url}/api/blog/posts/search-by-title?title=Hello
  POST   ${url}/api/blog/posts/publish   { "id": "<post-id>" }
`);

console.log('  Routes auto-generated:');
for (const r of routes) {
  console.log(`    ${r.method.padEnd(7)} ${r.path}`);
}
console.log();
