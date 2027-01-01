import { describe, it, expect } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import {
  crud,
  Crud,
  createLocalRunner,
  frond,
  Invocation,
  type App,
} from '@fougere/core';
import {
  configureFougere,
  releaseFougere,
  reloadFougere,
  useFougereApp,
} from '../src/server/boot.js';

class Post extends entity({ id: primary(), title: text() }) {}
class User extends entity({ id: primary(), name: text() }) {}
class PostHandler extends Crud<Post> {}
class UserHandler extends Crud<User> {}

const blog = () =>
  frond('blog', { entities: [Post], handlers: [crud(PostHandler, Post)] });
const people = () =>
  frond('people', { entities: [User], handlers: [crud(UserHandler, User)] });
const listPosts = (app: App) =>
  createLocalRunner(app)({ address: 'post', op: 'list' }, Invocation.empty);

describe('a reload after a reconfiguration', () => {
  it('serves the new fronds and releases the app the configuration replaced', async () => {
    configureFougere({ fronds: [blog()] });
    const before = await useFougereApp();

    configureFougere({ fronds: [blog(), people()] });
    const after = await reloadFougere();

    expect(after.fronds.servedNames()).toEqual(['post', 'user']);
    await expect(listPosts(before)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
    await expect(listPosts(after)).resolves.toMatchObject({ items: [] });
  });

  it('releases every app replaced since the last reload, not only the last one', async () => {
    configureFougere({ fronds: [blog()] });
    const first = await useFougereApp();
    configureFougere({ fronds: [blog()] });
    const second = await useFougereApp();

    configureFougere({ fronds: [blog(), people()] });
    await reloadFougere();

    await expect(listPosts(first)).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    await expect(listPosts(second)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it('keeps serving from the old app when the new one refuses to boot, and releases it at the next reload', async () => {
    configureFougere({ fronds: [blog()] });
    const before = await useFougereApp();

    configureFougere({
      fronds: [
        blog(),
        frond('broken', {
          handlers: [{ ctor: class BrokenHandler {}, deps: ['Missing'] }],
        }),
      ],
    });
    await expect(reloadFougere()).rejects.toThrow();
    await expect(listPosts(before)).resolves.toMatchObject({ items: [] });

    configureFougere({ fronds: [blog()] });
    await reloadFougere();
    await expect(listPosts(before)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it('keeps the new app when the one it replaced refuses afterwards', async () => {
    const boots: string[] = [];
    let refuse!: () => void;
    const refusal = new Promise<void>((_, reject) => {
      refuse = () => reject(new Error('the old one refuses'));
    });
    let reached!: () => void;
    const booting = new Promise<void>((resolve) => {
      reached = resolve;
    });
    configureFougere({
      fronds: [blog()],
      extensions: [
        {
          name: 'slow',
          up: () => {
            boots.push('old');
            reached();

            return refusal;
          },
        },
      ],
    });
    const refusalOfTheOld = useFougereApp().then(
      () => 'booted',
      (failure: Error) => failure.message,
    );
    await booting;

    configureFougere({
      fronds: [blog()],
      extensions: [
        {
          name: 'slow',
          up: () => {
            boots.push('new');
          },
        },
      ],
    });
    const app = await useFougereApp();
    refuse();
    expect(await refusalOfTheOld).toContain('the old one refuses');

    expect(await useFougereApp()).toBe(app);
    expect(boots).toEqual(['old', 'new']);
    await expect(reloadFougere()).resolves.toBeDefined();
  });
});

describe('a server that closes', () => {
  it('releases the app and those it replaced', async () => {
    configureFougere({ fronds: [blog()] });
    const replaced = await useFougereApp();
    configureFougere({ fronds: [blog()] });
    const current = await useFougereApp();
    await releaseFougere();

    await expect(listPosts(replaced)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
    await expect(listPosts(current)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it('boots nothing to release an app nobody asked for', async () => {
    const boots: string[] = [];
    configureFougere({
      fronds: [blog()],
      extensions: [
        {
          name: 'witness',
          up: () => {
            boots.push('up');
          },
        },
      ],
    });
    await releaseFougere();

    expect(boots).toEqual([]);
  });
});
