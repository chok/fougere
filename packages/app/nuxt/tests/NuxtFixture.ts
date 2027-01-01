import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadNuxt } from '@nuxt/kit';
import type { Nuxt } from '@nuxt/schema';
import { createApp, createRouter, toNodeListener, type EventHandler } from 'h3';

const HERE = dirname(fileURLToPath(import.meta.url));

/** A project on disk with one Nuxt app, loaded by Nuxt and answered by the handlers and the boot the module gave it. */
export class NuxtFixture {
  private readonly closing: (() => Promise<void>)[] = [];
  private server?: Server;

  private constructor(
    readonly root: string,
    readonly nuxt: Nuxt,
  ) {}

  static async load(
    files: Record<string, string>,
    options: Record<string, unknown> = {},
    dev = false,
  ): Promise<NuxtFixture> {
    const root = mkdtempSync(join(HERE, '.nuxt-fixture-'));
    const written = {
      'package.json': '{"name":"shop","type":"module"}',
      'fronds/blog/handlers/PostHandler.ts': NuxtFixture.POSTS,
      'apps/web/package.json': '{"name":"web","type":"module"}',
      ...files,
    };
    for (const [path, text] of Object.entries(written)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
    mkdirSync(join(root, 'node_modules'));
    symlinkSync(join(root, 'fronds'), join(root, 'node_modules/@fronds'));
    const nuxt = await loadNuxt({
      cwd: join(root, 'apps/web'),
      ready: true,
      dev,
      overrides: {
        modules: [[join(HERE, '../src/module.ts'), options]],
        telemetry: false,
      } as never,
    }).catch((refusal: unknown) => {
      rmSync(root, { recursive: true });
      throw refusal;
    });

    return new NuxtFixture(root, nuxt);
  }

  /** Starts the boot the module wrote, then answers each request through its handlers, in their order. */
  async listen(): Promise<string> {
    const plugin = await this.bootPlugin();
    await plugin({
      hooks: {
        hook: (_name: string, run: () => Promise<void>) => this.closing.push(run),
      },
    });

    const app = createApp();
    const router = createRouter();
    for (const { middleware, route, method, handler } of this.nuxt.options
      .serverHandlers) {
      if (!handler.includes('/src/runtime/')) continue;
      const answer = (
        (await import(/* @vite-ignore */ `${handler}.ts`)) as { default: EventHandler }
      ).default;
      if (middleware) app.use(answer);
      else router.add(route!, answer, method as never);
    }
    app.use(router);
    this.server = createServer(toNodeListener(app)).listen(0);
    await new Promise((ready) => this.server!.once('listening', ready));

    return `http://localhost:${(this.server.address() as AddressInfo).port}`;
  }

  /** What Nitro calls when its server closes. */
  async closeServer(): Promise<void> {
    for (const run of this.closing.splice(0)) await run();
  }

  /** Whether Nuxt starts again once this file of the project changes, by the rule Nuxt applies to `watch:`. */
  async restartsFor(path: string): Promise<boolean> {
    let restarted = false;
    this.nuxt.hook('restart', () => {
      restarted = true;
    });
    await this.nuxt.callHook('builder:watch', 'change', join(this.root, path));

    return restarted;
  }

  async remove(): Promise<void> {
    this.server?.close();
    await this.closeServer();
    await this.nuxt.close();
    rmSync(this.root, { recursive: true });
  }

  private async bootPlugin(): Promise<(nitro: unknown) => Promise<void>> {
    const file = join(this.nuxt.options.buildDir, 'fougere-boot.ts');
    await this.writeTemplates();

    return (
      (await import(/* @vite-ignore */ file)) as {
        default: (nitro: unknown) => Promise<void>;
      }
    ).default;
  }

  private async writeTemplates(): Promise<void> {
    for (const { filename, getContents } of this.nuxt.options.build.templates) {
      if (!filename?.startsWith('fougere-')) continue;
      const file = join(this.nuxt.options.buildDir, filename);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, await getContents!({} as never));
    }
  }

  private static readonly POSTS =
    'export default class PostHandler { async count(): Promise<number> { return 3; } }\n';
}
