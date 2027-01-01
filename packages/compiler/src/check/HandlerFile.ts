import ts from '@typescript/typescript6';
import { readFile } from 'node:fs/promises';
import type { Conventions } from '@fougere/core';
import type { HandlerEntry } from '@fougere/core/descriptor';

export interface HandlerDeclaration {
  /** Stable rule name — the same vocabulary `Splittability` uses. */
  rule: 'handler-declaration';
  frond: string;
  filePath: string;
  /** The handler that hosts it. */
  handler: string;
  /** What is declared — `AGREED_WITHIN`, `says`, `Assessment`. */
  subject: string;
  /** What it is in the source: a value, or a shape. */
  kind: 'value' | 'shape';
  message: string;
}

/** A handler's file, which holds its handler and nothing else. */
export class HandlerFile {
  constructor(
    private readonly frond: string,
    private readonly handler: Pick<HandlerEntry, 'name' | 'filePath'>,
  ) {}

  /** What it declares besides: a rule belongs in `rules/`, a service in `services/`. */
  async besides({ dirs }: Conventions): Promise<HandlerDeclaration[]> {
    const { name, filePath } = this.handler;
    const text = await readFile(filePath, 'utf8').catch(() => '');
    const { statements } = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest);

    return statements
      .flatMap((statement) => this.declaredBy(statement))
      .map(({ subject, kind }) => ({
        rule: 'handler-declaration',
        frond: this.frond,
        filePath,
        handler: name,
        subject,
        kind,
        message:
          kind === 'value'
            ? `'${subject}' is declared in ${name}, so nothing else can use it. Move it to ` +
              `\`${dirs.rules}/\` if it only needs its arguments, or to \`${dirs.services}/\` if it has dependencies.`
            : `'${subject}' is declared in ${name}, so nothing else can name this shape. Move it to ` +
              `\`${dirs.entities}/\` beside the entity it describes, or to \`${dirs.rules}/\`.`,
      }));
  }

  private declaredBy(
    statement: ts.Statement,
  ): Pick<HandlerDeclaration, 'subject' | 'kind'>[] {
    if (ts.isVariableStatement(statement)) {
      return statement.declarationList.declarations.flatMap(({ name }) =>
        ts.isIdentifier(name) ? [{ subject: name.text, kind: 'value' as const }] : [],
      );
    }
    if (ts.isFunctionDeclaration(statement) && statement.name)
      return [{ subject: statement.name.text, kind: 'value' }];
    if (
      ts.isInterfaceDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement) ||
      ts.isEnumDeclaration(statement)
    ) {
      return [{ subject: statement.name.text, kind: 'shape' }];
    }

    return [];
  }
}
