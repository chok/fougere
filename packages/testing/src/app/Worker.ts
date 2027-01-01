import { inject, type ProvidedContext } from 'vitest';

declare module 'vitest' {
  interface ProvidedContext {
    fougereSplit?: boolean;
    fougerePlatform?: boolean;
  }
}

/** The Vitest worker a test runs in, when it runs in one. */
export class Worker {
  /** The test file running now. */
  static get testPath(): string | undefined {
    return Worker.current?.filepath;
  }

  /** What the Vitest config provides under a name. */
  static provided<Name extends keyof ProvidedContext>(
    name: Name,
  ): ProvidedContext[Name] | undefined {
    return Worker.current && inject(name);
  }

  private static get current(): { filepath?: string } | undefined {
    return (globalThis as { __vitest_worker__?: { filepath?: string } })
      .__vitest_worker__;
  }
}
