/** The operations of a handler: its public methods, inherited ones included, each copied from its signature. */
import { Markers, RouteAddress, type DeclaredError } from '@fougere/core';
import { addressOf, type OperationsMap } from '@fougere/core/descriptor';
import { ANONYMOUS_SCHEMA_NAME } from '@fougere/schema';
import { WrittenOperation, isTypeNode, type DeclaredOperation, type DeclaredOutput, type DeclaredParam } from '@fougere/core/node';
import type ts from '@typescript/typescript6';
import { record } from './run.js';
import { docSentenceOf } from './docSentence.js';
import { parseRefusals } from './handler-parser.js';
import { checkedSourceOf, findDefaultClass, getTS, loadTS, projectOf } from './TypeProgram.js';
import { baseOf } from './heritage.js';
import { hiddenIn } from './hiddenIn.js';
import { answeredBy, notData } from './notData.js';
import { isSchema, TypeReader, UNBOUND, type Bound } from './TypeReader.js';

/** One public method: where its types are written, and what stands for the generics of the class declaring it. */
interface Method {
  name: string;
  declared: ts.MethodDeclaration | ts.SignatureDeclaration;
  bound: Bound;
}

const written = new WeakMap<object, DeclaredOperation>();

/** The operation a contract was read from, as `fronds.ts` writes it. */
export const operationOf = (contract: object): DeclaredOperation | undefined => written.get(contract);

export async function readOperations(
  filePath: string,
  handlerName: string,
  collected: ReadonlySet<string>,
  explicitInputs: ReadonlySet<string>,
  projectRoot?: string,
): Promise<OperationsMap> {
  await loadTS();
  const { program } = projectOf(filePath, projectRoot);
  const { source, checker } = checkedSourceOf(filePath, projectRoot);
  const cls = findDefaultClass(source);
  const reader = new TypeReader(program, checker);
  const refused = await parseRefusals(filePath, (name) => name.startsWith(`${handlerName}.`), projectRoot)
    .catch(() => new Map<string, DeclaredError[]>());
  const operations: OperationsMap = new Map();

  for (const method of cls ? methodsOf(cls, reader, checker, (base) => unreadable(filePath, base)) : []) {
    const errors = refused.get(`${handlerName}.${method.name}`);
    const stated = explicitInputs.has(new RouteAddress({ address: addressOf(handlerName), operation: method.name }).toString());
    const operation = await read(method, reader, checker);
    sayUnchecked(operation.params, `${handlerName}.${method.name}`, filePath);
    refuseUnions(method, operation, reader, { filePath, subject: `${handlerName}.${method.name}`, stated });
    if (!stated) await refuseHidden(method, operation, checker, reader, { filePath, subject: `${handlerName}.${method.name}` });
    const settled = { ...operation, params: settledBody(operation.params, `${handlerName}.${method.name}`, { filePath, collected, stated }), ...(errors?.length ? { errors } : {}) };
    const contract = new WrittenOperation(method.name, settled, collected).contract();
    written.set(contract, settled);
    operations.set(method.name, contract);
  }

  return operations;
}

async function read({ name, declared, bound }: Method, reader: TypeReader, checker: ts.TypeChecker): Promise<DeclaredOperation> {
  const typescript = getTS();
  const params = await Promise.all(declared.parameters.map(async (param) => [param.name.getText(), await reader.param(param, bound)] as const));
  const signature = checker.getSignatureFromDeclaration(declared);
  const returned = answeredBy(signature, checker);
  const output = await reader.answer(declared.type ?? typescript.getJSDocReturnType(declared) ?? (signature && reader.nodeOf(signature.getReturnType())), bound);
  const refused = returned && !isRead(output) ? notData(returned, name, checker) : undefined;
  const description = docSentenceOf(declared, declared.getSourceFile());

  return {
    params: Object.fromEntries(params),
    ...(output === undefined ? {} : { output: refused ? { ...rawOf(output), notData: refused } : output }),
    ...(description ? { description } : {}),
  };
}

/** An answer read through two views, or a listener of two facts: one operation each. */
function refuseUnions(
  { declared }: Method,
  { params, output }: DeclaredOperation,
  reader: TypeReader,
  { filePath, subject, stated }: { filePath: string; subject: string; stated: boolean },
): void {
  const answers = typeOf(output);
  const answered: unknown = Array.isArray(answers) ? answers[0] : answers;
  if (!stated && typeof answered === 'object' && answered !== null && reader.schemasOf(answered).length > 0) {
    const [handler, method] = subject.split('.') as [string, string];
    record({
      severity: 'blocking',
      code: 'output-contract-ambiguous',
      filePath,
      subject,
      message: `Fougere cannot tell which view ${subject} answers through: ${declared.type?.getText() ?? rawOf(answered as DeclaredOutput).raw}. `
        + 'Write one operation per type, or declare it in frond.config.ts: '
        + `operations: { '${new RouteAddress({ address: addressOf(handler), operation: method })}': { output } }.`,
    });
  }
  Object.values(params).forEach((param, at) => {
    const type = typeOf(param);
    if (!isTypeNode(type) || type.args.length > 0 || !Markers.find(type.of)?.listens) return;
    record({
      severity: 'blocking',
      code: 'fact-contract-ambiguous',
      filePath,
      subject,
      message: `${subject} listens to ${declared.parameters[at]?.type?.getText() ?? type.of}, and a parameter takes one fact. `
        + 'Write one method per fact.',
    });
  });
}

/** An answer whose type could not be read, holding an entity with a field no caller may see. */
async function refuseHidden(
  { declared }: Method,
  { output }: DeclaredOperation,
  checker: ts.TypeChecker,
  reader: TypeReader,
  { filePath, subject }: { filePath: string; subject: string },
): Promise<void> {
  const answers = typeOf(output);
  const answered: unknown = Array.isArray(answers) ? answers[0] : answers;
  if (typeof answered !== 'object' || answered === null || !('raw' in answered) || reader.schemasOf(answered).length > 0) return;
  const returned = answeredBy(checker.getSignatureFromDeclaration(declared), checker);
  const hidden = returned ? await hiddenIn(returned, checker, reader) : [];
  if (hidden.length === 0) return;

  const [handler, method] = subject.split('.') as [string, string];
  record({
    severity: 'blocking',
    code: 'answer-unmasked',
    filePath,
    subject,
    message: `${subject} answers ${(answered as { raw: string }).raw}, which holds ${hidden.join(', ')}, and Fougere cannot tell where: `
      + `a field ${hidden[0]} keeps from its callers would go out. Answer a plain object type, or declare it in frond.config.ts: `
      + `operations: { '${new RouteAddress({ address: addressOf(handler), operation: method })}': { output } }.`,
  });
}

/** An object holding something JSON cannot carry reaches the handler as it was sent. */
function sayUnchecked(params: DeclaredOperation['params'], subject: string, filePath: string): void {
  for (const [name, declared] of Object.entries(params)) {
    const type = typeOf(declared);
    if (typeof type !== 'object' || type === null || !('raw' in type) || !(type as { raw: string }).raw.includes('{')) continue;
    record({
      severity: 'warning',
      code: 'input-unchecked',
      filePath,
      subject,
      message: `${subject} takes ${name}: ${(type as { raw: string }).raw}, which holds itself or something JSON cannot carry, so nothing checks what it is sent. `
        + 'Leave that out of the request, or take an entity.',
    });
  }
}

/** Whether an answer is a schema, or several of one, which says what of it goes out. */
function isRead(output: DeclaredOutput | undefined): boolean {
  const type = typeOf(output);

  return isSchema(Array.isArray(type) ? type[0] : type);
}

const typeOf = (declared: DeclaredParam | undefined): unknown =>
  (typeof declared === 'object' && 'type' in declared ? declared.type : declared);

const rawOf = (output: DeclaredOutput): { raw: string } =>
  (typeof output === 'object' && 'raw' in output ? output : { raw: 'unknown' });

/** The public methods of a class, then those of each class above it that nothing below wrote. */
function methodsOf(
  cls: ts.ClassDeclaration,
  reader: TypeReader,
  checker: ts.TypeChecker,
  unread: (base: string) => void,
  bound: Bound = UNBOUND,
  seen = new Set<string>(['constructor']),
): Method[] {
  const typescript = getTS();
  const { ModifierFlags } = typescript;
  const own = cls.members.flatMap((member) => {
    if (!typescript.isMethodDeclaration(member) || !typescript.isIdentifier(member.name) || seen.has(member.name.text)) return [];
    const name = member.name.text;
    seen.add(name);
    if (typescript.getCombinedModifierFlags(member) & (ModifierFlags.Private | ModifierFlags.Protected | ModifierFlags.Static)) return [];

    return [{ name, declared: member, bound }];
  });

  const base = baseOf(cls);
  if (!base) return own;
  const above = reader.symbolOf(base.expression)?.declarations?.find(typescript.isClassDeclaration);
  if (above) return [...own, ...methodsOf(above, reader, checker, unread, reader.bind(above.typeParameters, base.typeArguments, bound), seen)];

  const built = checker.getPropertiesOfType(checker.getTypeAtLocation(base)).flatMap((property) => {
    const declared = property.declarations?.find(typescript.isMethodDeclaration);

    return declared && !seen.has(property.name) && !(typescript.getCombinedModifierFlags(declared) & (ModifierFlags.Private | ModifierFlags.Protected)) ? [{ name: property.name, declared, bound: UNBOUND }] : [];
  });
  if (built.length === 0) unread(base.expression.getText());

  return [...own, ...built];
}

/** Of several parameters that could be the body, none is taken: the author says which, and each is kept as a name. */
function settledBody(
  params: DeclaredOperation['params'],
  subject: string,
  { filePath, collected, stated }: { filePath: string; collected: ReadonlySet<string>; stated: boolean },
): DeclaredOperation['params'] {
  const bodies = new WrittenOperation(subject, { params }, collected).bodies();
  if (bodies.size < 2) return params;
  if (!stated) {
    const [handler, method] = subject.split('.') as [string, string];
    record({
      severity: 'blocking',
      code: 'input-contract-ambiguous',
      filePath,
      subject,
      message: `Fougere cannot tell which parameter of ${subject} is its input: `
        + `${[...bodies].map(([name, schema]) => (schema.name === ANONYMOUS_SCHEMA_NAME ? name : `${name}: ${schema.name}`)).join('; ')}. `
        + `Declare it in frond.config.ts: operations: { '${new RouteAddress({ address: addressOf(handler), operation: method })}': { input } }.`,
    });
  }

  return Object.fromEntries(Object.entries(params).map(([name, declared]): [string, DeclaredParam] => {
    const body = bodies.get(name);

    return [name, body ? { raw: body.name } : declared];
  }));
}

function unreadable(filePath: string, base: string): void {
  record({
    severity: 'warning',
    code: 'heritage-unresolved',
    filePath,
    message: `Cannot read the class ${base} this handler extends, so its operations are missing. `
      + 'List them in frond.config.ts under operations:.',
  });
}
