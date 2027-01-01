import ts from '@typescript/typescript6';
import { oneOf, type Field, type Shape } from '@fougere/schema';

/** A choice between literals of one kind, `'small' | 'large'`. */
export class Choice {
  private readonly values: readonly (string | number | boolean | undefined)[];

  constructor(members: readonly ts.TypeNode[]) {
    this.values = members.map((member) => this.valueOf(member));
  }

  /** `undefined` when a member is no literal, or two are of different kinds. */
  shape(): Shape | undefined {
    const [kind, ...others] = new Set(this.values.map((value) => typeof value));

    return others.length === 0 &&
      (kind === 'string' || kind === 'number' || kind === 'boolean')
      ? ({ type: kind, enum: this.values } as Shape)
      : undefined;
  }

  /** The words or numbers as an entity writes them: `oneOf('small', 'large')`. */
  field(): Field | undefined {
    const values = this.shape()?.enum as [string, ...string[]] | undefined;

    return values && typeof values[0] !== 'boolean' ? oneOf(...values) : undefined;
  }

  private valueOf(member: ts.TypeNode): string | number | boolean | undefined {
    if (!ts.isLiteralTypeNode(member)) return undefined;
    const { literal } = member;
    if (ts.isStringLiteral(literal)) return literal.text;
    if (ts.isNumericLiteral(literal)) return Number(literal.text);
    if (literal.kind === ts.SyntaxKind.TrueKeyword) return true;

    return literal.kind === ts.SyntaxKind.FalseKeyword ? false : undefined;
  }
}
