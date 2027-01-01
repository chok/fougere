import type { Diagnostic, FrondDescriptor } from '@fougere/core';
import { Project, ProjectFile } from '@fougere/core/node';

/** The fronds a project writes by hand in `fronds.ts`, against those its sources hold. */
export class FrondsFile {
  constructor(
    private readonly project: { root: string; fronds: readonly FrondDescriptor[] },
  ) {}

  /** The handlers and the operations the file leaves out, which the app starts without. */
  async missing(): Promise<Omit<Diagnostic, 'severity'>[]> {
    const filePath = new Project(this.project.root).frondsFile;
    if (!filePath) return [];
    const { fronds: writtenFronds } = await new ProjectFile(filePath).appOptions();

    return this.project.fronds.flatMap(({ name, handlers }) =>
      handlers.flatMap(({ ctor, operations }) => {
        const handler = writtenFronds
          .find((frond) => frond.name === name)
          ?.handlers.find((one) => one.ctor.name === ctor.name);
        if (!handler) {
          return [
            {
              code: 'handler-unstated',
              filePath,
              subject: ctor.name,
              message: `${ctor.name} is in the code of the frond '${name}' but not in fronds.ts, so the app starts without it.`,
            },
          ];
        }

        return [...operations.keys()]
          .filter((operation) => !handler.operations.has(operation))
          .map((operation) => ({
            code: 'operation-unstated',
            filePath,
            subject: `${ctor.name}.${operation}`,
            message:
              `${ctor.name}.${operation} is public but not in fronds.ts, so the app starts without it. ` +
              `Add it: operations: { ${operation}: { params: { … }, output: … } }, or make the method private.`,
          }));
      }),
    );
  }
}
