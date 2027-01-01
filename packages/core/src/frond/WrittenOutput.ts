import { BootError } from '../BootError.js';
import type { SchemaView } from '@fougere/schema';
import { Markers } from '../extension/Markers.js';
import type { DeclaredOutput } from '../wire/DeclaredType.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { TypeRef } from '../wire/TypeRef.js';
import { WrittenParam, type Written } from './WrittenParam.js';
import { WrittenType } from './WrittenType.js';

/** What an operation written by hand answers. */
export class WrittenOutput {
  /** What TypeScript knows nothing of, and says no more about how many. */
  private static readonly UNTOLD: readonly string[] = ['unknown', 'any'];

  private readonly written: Written;

  constructor(declared: DeclaredOutput) {
    this.written = WrittenParam.unwrap(declared);
  }

  /** The first thing in it that is not data, when the scan found one. */
  get notData(): string | undefined {
    const { type } = this.written;

    return typeof type === 'object' && WrittenType.isRaw(type) ? type.notData : undefined;
  }

  answer(): Pick<OperationContract, 'output' | 'cardinality'> {
    const { type, optional, nullable } = this.written;
    const cardinality = optional || nullable ? 'maybe' : 'one';

    if (typeof type === 'string' || WrittenType.isField(type))
      return { cardinality: 'none' };
    if (WrittenType.isArray(type))
      return {
        ...(this.isSchema(type[0]) ? { output: type[0] } : {}),
        cardinality: 'many',
      };
    if (WrittenType.isMarker(type)) return this.answerOfMarker(type);
    if (WrittenType.isRaw(type))
      return {
        cardinality: WrittenOutput.UNTOLD.includes(type.raw) ? 'none' : cardinality,
      };

    return { output: type, cardinality };
  }

  returnType(): TypeRef {
    const { type, optional, nullable } = this.written;

    return {
      ...WrittenType.read(type).ref,
      ...(optional ? { undefined: true } : {}),
      ...(nullable ? { nullable: true } : {}),
    };
  }

  private answerOfMarker({
    of,
    args,
  }: {
    of: string;
    args: readonly SchemaView[];
  }): Pick<OperationContract, 'output' | 'cardinality'> {
    const { answer } = Markers.resolve(of);
    if (!answer) {
      throw new BootError({
        code: 'output-not-an-answer',
        subject: of,
        message: `${of} is no answer: an operation takes it, and answers a schema, [schema] or Page(schema).`,
      });
    }
    const { schema, cardinality } = answer(...args);

    return { ...(schema ? { output: schema } : {}), cardinality };
  }

  private isSchema(value: unknown): value is SchemaView {
    return typeof (value as Partial<SchemaView>).getFields === 'function';
  }
}
