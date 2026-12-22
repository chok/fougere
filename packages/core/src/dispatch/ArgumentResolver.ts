import { InputRefusal, Shapes, type SchemaView, type Shape } from '@fougere/schema';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { BindingPlan } from '../wire/binding.js';
import { ErrorCode } from '../wire/ErrorCode.js';
import { FougereError } from '../wire/FougereError.js';
import type { Container } from '@fougere/container';
import type { EntityLookup } from './EntityLookup.js';
import { BindingSources } from '../extension/BindingSources.js';
import { Markers } from '../extension/Markers.js';
import { parametersSchema, type ParamSource } from './parametersSchema.js';
import { InputView } from './InputView.js';
import { ListQuery } from './ListQuery.js';

/** Resolves an operation's declared binding plan against one invocation. */
export class ArgumentResolver {
  constructor(
    private readonly scope?: Container,
    private readonly entities?: EntityLookup,
  ) {}

  async resolve(plan: BindingPlan, ctx: InvocationContext, output?: SchemaView): Promise<unknown[]> {
    const args: unknown[] = [];
    const body = ArgumentResolver.bodyOf(plan, ctx);
    const parameters = this.judged(plan, ctx, (source) => ArgumentResolver.sent(source, ctx, body));

    for (const binding of plan) {
      switch (binding.source.kind) {
        case 'value': {
          args.push(Markers.resolve(binding.source.type).value!(ctx));
          break;
        }
        case 'param': {
          args.push(parameters[binding.source.name]);
          break;
        }
        case 'fact':
        case 'pipe':
        case 'input': {
          if (ctx.input === undefined && !binding.optional) throw ArgumentResolver.refused(binding.name, 'Required');
          args.push(ctx.input);
          break;
        }
        case 'query': {
          args.push(ListQuery.read(ctx.query, output));
          break;
        }
        default: {
          const source = BindingSources.resolve(binding.source.kind);
          const call = { ctx, scope: this.scope };
          const value = await source.resolve(binding.source, call);
          if (value === undefined && !binding.optional) {
            source.missing?.(binding.source, call);
            throw ArgumentResolver.refused(binding.name, 'Required');
          }
          args.push(value);
        }
      }
    }

    return args;
  }

  /** The arguments code wrote, judged as a door would have judged them. */
  given(plan: BindingPlan, input: SchemaView | undefined, ctx: InvocationContext): unknown[] {
    const args = ctx.args ?? [];
    const parameters = this.judged(plan, ctx, (_source, at) => args[at]);

    return plan.map((binding, index) => {
      const value = args[index];
      switch (binding.source.kind) {
        case 'value':
          return value ?? Markers.resolve(binding.source.type).value!(ctx);
        case 'fact':
        case 'pipe':
        case 'input':
          return new InputView(input).judge({ ...ctx, input: value }).input;
        case 'param':
          return parameters[binding.source.name];
        case 'query':
          return value;
        default:
          return BindingSources.resolve(binding.source.kind).given(binding.source, value, { ctx, scope: this.scope, input });
      }
    });
  }

  private static bodyOf(plan: BindingPlan, ctx: InvocationContext): Record<string, unknown> | undefined {
    if (plan.some((binding) => binding.source.kind === 'input')) return undefined;
    if (!ctx.input || typeof ctx.input !== 'object' || Array.isArray(ctx.input)) return undefined;

    const params = plan.flatMap(({ source }) => (source.kind === 'param' ? [source] : []));
    const designated = new Set(params.flatMap((param) => (param.identifies ? [param.identifies] : [])));
    const changed = params.filter((param) => !param.identifies && param.field && designated.has(param.field.entity));
    const body = ctx.input as Record<string, unknown>;
    const read = changed.some(({ name }) => ctx.params[name] === undefined && ctx.query[name] === undefined && body[name] !== undefined);
    if (!read) return undefined;

    const names = new Set(params.map((param) => param.name));
    const stranger = Object.keys(body).find((key) => !names.has(key));
    if (stranger !== undefined) throw ArgumentResolver.refused(stranger, InputRefusal.unknownField);

    return Object.fromEntries(changed.map(({ name }) => [name, body[name]]));
  }

  /** What the request carries for a parameter, a text read as what the parameter is. */
  private static sent(source: ParamSource, ctx: InvocationContext, body?: Record<string, unknown>): unknown {
    const { name, shape } = source;
    const value: unknown = [ctx.params[name], ctx.query[name], body?.[name]].find((one) => one !== undefined);
    if (Shapes.of(shape).base?.type !== 'array') return Shapes.fromText(shape, value);

    const read = Shapes.fromText(shape, value);
    const items = shape?.items as Shape | undefined;

    return read === undefined ? undefined : (Array.isArray(read) ? read : [read]).map((one) => Shapes.fromText(items, one));
  }

  /** Every parameter outside the body, judged at once so a call hears all that is wrong with it. */
  private judged(plan: BindingPlan, ctx: InvocationContext, valueOf: (source: ParamSource, at: number) => unknown): Record<string, unknown> {
    const input = Object.fromEntries(plan.flatMap(({ source }, at) => {
      const value = source.kind === 'param' ? valueOf(source, at) : undefined;

      return source.kind === 'param' && value !== undefined ? [[source.name, value] as const] : [];
    }));

    return new InputView(parametersSchema(plan, this.entities)).judge({ ...ctx, input }).input as Record<string, unknown>;
  }

  private static refused(name: string, message: string): FougereError {
    return new FougereError({
      code: ErrorCode.VALIDATION_FAILED,
      message: `${name}: ${message}`,
      details: [{ path: [name], message }],
    });
  }
}
