interface NodeProcess {
  env?: Record<string, string | undefined>;
  getBuiltinModule?(id: string): unknown;
}

/** What this runtime hands over, read at run time so that no bundle names it; a browser hands nothing. */
export class Runtime {
  static get env(): Record<string, string | undefined> {
    return Runtime.process?.env ?? {};
  }

  /** A Node builtin, where this runtime has it. */
  static builtin<Module>(id: string): Module | undefined {
    return Runtime.process?.getBuiltinModule?.(id) as Module | undefined;
  }

  private static get process(): NodeProcess | undefined {
    return (globalThis as { process?: NodeProcess }).process;
  }
}
