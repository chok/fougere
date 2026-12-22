/** One way to make Fougere misread a form: the built file, and what is replaced in it. */
export interface Break {
  name: string;
  file: string;
  from: string;
  to: string;
}

const reader = 'compiler/dist/scan/TypeReader.js';
const emitted = 'compiler/dist/scan/appOptions.js';
const dropped = (name: string, from: string): Break => ({ name, file: emitted, from, to: from.replace(/^\S+/, 'false') });

/** A type whose marker is gone, scanned or written by hand. */
const unmarked = (name: string): Break => ({ name, file: 'core/dist/extension/Markers.js', from: `['${name}',`, to: `['No${name}',` });

/** Every form a project may be written with, misread once. */
export const breaks: Break[] = [
  unmarked('Fact'),
  unmarked('Pipe'),
  unmarked('State'),
  unmarked('ListOptions'),
  unmarked('InvocationContext'),
  unmarked('Page'),
  unmarked('ListResult'),
  { name: 'T[]', file: reader, from: 'isArrayTypeNode(node)', to: 'isNamedTupleMember(node)' },
  { name: 'an object written in place', file: reader, from: 'isTypeLiteralNode(node)', to: 'isNamedTupleMember(node)' },
  { name: 'an object answered in place', file: reader, from: 'object ? await this.shapes.schema(object.node, object.bound) ?? type : type', to: 'type' },
  { name: 'a choice of words', file: reader, from: 'words && node', to: 'false && node' },
  { name: 'an optional property in place', file: 'compiler/dist/scan/ShapeReader.js', from: '!member.questionToken', to: 'true' },
  { name: 'T | undefined', file: reader, from: 'node.types.some(isAbsent)', to: 'false' },
  { name: 'T | null', file: reader, from: 'node.types.some(isNull)', to: 'false' },
  { name: 'an alias of the project', file: reader, from: '!typescript.isTypeAliasDeclaration(declared)', to: 'true' },
  { name: 'a generic of a base', file: reader, from: 'if (argument)', to: 'if (false)' },
  { name: 'a type TypeScript infers', file: 'compiler/dist/scan/operations.js', from: 'signature && reader.nodeOf', to: 'false && reader.nodeOf' },
  { name: 'Partial<T>', file: reader, from: "utility === 'Partial'", to: 'false' },
  { name: 'Pick<T> and Omit<T>', file: reader, from: "utility === 'Pick'", to: "utility === 'Omit'" },
  { name: 'a number or a boolean parameter', file: 'core/dist/frond/WrittenType.js', from: 'ofShape({ type }, type)', to: 'ofShape({}, type)' },
  { name: 'an optional parameter', file: 'core/dist/frond/WrittenParam.js', from: 'const { nullable, optional = false } = this.written', to: 'const { nullable } = this.written, optional = false' },
  { name: "Post['title'], the field's rules", file: reader, from: 'isIndexedAccessTypeNode(node)', to: 'isNamedTupleMember(node)' },
  unmarked('Primary'),
  unmarked('Create'),
  unmarked('Update'),
  { name: 'a collected parameter', file: 'core/dist/frond/WrittenType.js', from: 'collected.has(', to: '!collected.has(' },
  { name: 'an inherited constructor', file: 'compiler/dist/scan/deps.js', from: ': inherited(cls, checker, reader)', to: ': []' },
  { name: 'several storages inherited', file: 'compiler/dist/scan/deps.js', from: 'checker.isTupleType(type)', to: 'false' },
  { name: 'an operation inherited', file: 'compiler/dist/scan/operations.js', from: 'if (above)', to: 'if (false)' },
  dropped('extends Repository<T>', 'entry.extends ?'),
  { name: 'a view, Crud<PostPublic>', file: 'core/dist/prefab/Extended.js', from: 'args.length === 1', to: 'args.length === 0' },
  { name: 'a generic two classes up', file: 'compiler/dist/scan/heritage.js', from: 'cls = above', to: 'cls = undefined' },
  { name: 'a generic passed up, Mirror<T>', file: 'compiler/dist/scan/heritage.js', from: 'if (argument)', to: 'if (false)' },
  dropped('a surface', 'h.surface ?'),
  dropped('an abstract class', 'p.abstract ?'),
  dropped('a generic service, Recent<T>', 'p.generics ?'),
  { name: 'a link in front of a facade', file: 'compiler/dist/scan/entries.js', from: 'one.isClass || one.partial', to: 'one.isClass' },
  { name: 'a view asked of a repository', file: 'core/dist/wire/Dependency.js', from: 'READS_ROWS.has(type)', to: 'false' },
  { name: 'a generic service by hand', file: 'core/dist/wire/Dependency.js', from: 'args.get(dependency) ??', to: '' },
  dropped('implements Partial<T>', 'p.implements?.length ?'),
  dropped("a door link's answers", 'p.answers ?'),
  dropped("a collector's refusals", 'c.errors ?'),
  dropped("a computed field's type", 'typed.length ?'),
  { name: 'a seed', file: emitted, from: 'if (frond.seeds.length)', to: 'if (false)' },
  { name: 'an extension', file: emitted, from: 'if (frond.extensions?.length)', to: 'if (false)' },
  { name: 'a class exported after', file: 'compiler/dist/scan/TypeProgram.js', from: 'ts.isExportAssignment(stmt)', to: 'false' },
  { name: 'surfaces:', file: 'core/dist/descriptor/Frond.js', from: 'this.surfaces ?? {}', to: '{}' },
  { name: 'an operation sent to another handler', file: 'core/dist/operation/OperationResolution.js', from: 'this.override?.handlerName', to: 'undefined' },
  { name: "[Post, 'title'] by hand", file: 'core/dist/frond/WrittenType.js', from: 'field: { entity: entity.name, name }, ', to: '' },
  { name: 'errors by hand', file: 'core/dist/frond/WrittenOperation.js', from: 'errors ?', to: 'false ?' },
  { name: 'a description by hand', file: 'core/dist/frond/WrittenOperation.js', from: 'description ?', to: 'false ?' },
  { name: "a parameter on the card", file: 'core/dist/boot/AppCard.js', from: 'binding.map((bound)', to: '[].map((bound)' },
  { name: 'frond.config.ts', file: emitted, from: 'if (config)', to: 'if (false)' },
];
