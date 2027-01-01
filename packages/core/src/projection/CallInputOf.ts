import type { Comparison } from '../storage/Criterion.js';
import type { ListOptions } from '../storage/ListOptions.js';
import type { Answer } from '../wire/Answer.js';
import type { FougereOperations } from '../wire/FougereOperations.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { Rows } from '../wire/Rows.js';

/** What a page may send any operation, when nothing says what this one takes. */
type AnyCallInput = Partial<Pick<InvocationContext, 'params' | 'query' | 'input'>>;

/**
 * What a page may send an operation: its parameters by name, the filter of a list, and its body.
 * Ex: of `post.list`, `{ query: { where: { title: { contains: 'oak' } } } }`, and `titel` does not compile.
 */
export type CallInputOf<
  Handler,
  Address extends string,
  Op extends keyof Handler & string,
> =
  Taken<Address, Op> extends { params: infer Positions }
    ? {
        params?: Parameters<Handler, Op, Positions>;
        query?: Parameters<Handler, Op, Positions> &
          (Taken<Address, Op> extends { list: true }
            ? ListInput<Answer<Handler, Op>>
            : unknown);
        input?: Taken<Address, Op> extends { input: infer Position }
          ? Written<Argument<Handler, Op, Position>>
          : Parameters<Handler, Op, Positions>;
      }
    : AnyCallInput;

/**
 * Refuses a filter on a field the rows do not have, beside others they do: a function giving its input is not checked for it.
 * Ex: `() => ({ query: { where: { title, titel } } })`.
 */
export type KnownCriteria<Input, Admitted> = Input extends {
  query?: { where?: infer Where };
}
  ? [Exclude<KeysOf<Where>, KeysOf<CriteriaIn<Admitted>>>] extends [never]
    ? unknown
    : {
        query: {
          where: Record<Exclude<KeysOf<Where>, KeysOf<CriteriaIn<Admitted>>>, never>;
        };
      }
  : unknown;

type CriteriaIn<Admitted> = Admitted extends { query?: infer Query }
  ? string extends keyof NonNullable<Query>
    ? Record<string, unknown>
    : NonNullable<Query> extends { where?: infer Where }
      ? NonNullable<Where>
      : never
  : never;

type KeysOf<Value> = Value extends unknown ? keyof Value : never;

/** The operations a page may read with: every one, less those known to change something. */
export type ReadOf<Handler, Address extends string> = {
  [Op in keyof Handler & string]: Taken<Address, Op> extends { writes: true }
    ? never
    : Op;
}[keyof Handler & string];

type Taken<
  Address extends string,
  Op extends string,
> = `${Address}.${Op}` extends keyof FougereOperations
  ? FougereOperations[`${Address}.${Op}`]
  : unknown;

type Argument<Handler, Op extends keyof Handler, Position> = Handler[Op] extends (
  ...args: infer Arguments
) => unknown
  ? NonNullable<Arguments[Position & keyof Arguments]>
  : never;

/** A parameter travels as itself, or as the text a path or a query holds. */
type Parameters<Handler, Op extends keyof Handler, Positions> = {
  [Name in keyof Positions]?: Written<Argument<Handler, Op, Positions[Name]>> | string;
};

/** A date may be written as its text, wherever it is in a body. */
type Written<Value> = Value extends Date
  ? Date | string
  : Value extends readonly (infer Item)[]
    ? Written<Item>[]
    : Value extends object
      ? { [Key in keyof Value]: Written<Value[Key]> }
      : Value;

/** The options of a list, a number being written as the text of a URL too. */
type Listing = {
  [Option in Exclude<keyof ListOptions, 'where' | 'orderBy'>]?:
    | ListOptions[Option]
    | (NonNullable<ListOptions[Option]> extends number ? string : never);
};

type ListInput<Answered> = Answered extends
  | readonly unknown[]
  | { items: readonly unknown[] }
  ? Listing &
      Criteria<Rows<Answered>> & {
        where?: Criteria<Rows<Answered>>;
        orderBy?: keyof Rows<Answered> & string;
      }
  : Record<string, unknown>;

type Criteria<Row> = {
  [Name in keyof Row]?:
    | Written<Row[Name]>
    | readonly Written<Row[Name]>[]
    | Comparison
    | string
    | null;
};
