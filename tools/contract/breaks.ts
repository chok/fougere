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
  { name: 'T | undefined', file: reader, from: 'node.types.some(isAbsent)', to: 'false' },
  { name: 'T | null', file: reader, from: 'node.types.some(isNull)', to: 'false' },
  { name: 'an alias of the project', file: reader, from: '!typescript.isTypeAliasDeclaration(declared)', to: 'true' },
  { name: 'a generic of a base', file: reader, from: 'if (argument)', to: 'if (false)' },
  { name: 'a type TypeScript infers', file: 'compiler/dist/scan/operations.js', from: 'signature && reader.nodeOf', to: 'false && reader.nodeOf' },
  { name: 'Partial<T>', file: reader, from: "utility === 'Partial'", to: 'false' },
  { name: 'Pick<T> and Omit<T>', file: reader, from: "utility === 'Pick'", to: "utility === 'Omit'" },
  { name: 'a number parameter', file: 'core/dist/bindingPlan.js', from: "typeName === 'number'", to: 'false' },
  { name: 'a boolean parameter', file: 'core/dist/bindingPlan.js', from: "typeName === 'boolean'", to: 'false' },
  { name: 'an optional parameter', file: 'core/dist/bindingPlan.js', from: 'optional: param.optional ?? false', to: 'optional: false' },
  { name: "Post['title'], the field's rules", file: reader, from: 'isIndexedAccessTypeNode(node)', to: 'isNamedTupleMember(node)' },
  unmarked('Primary'),
  unmarked('Create'),
  unmarked('Update'),
  { name: 'a collected parameter', file: 'core/dist/module/collector/source.js', from: 'collectorTypeNames.has(typeName)', to: 'false' },
  { name: 'an inherited constructor', file: 'compiler/dist/scan/deps.js', from: ': inherited(cls, checker, reader)', to: ': []' },
  { name: 'several storages inherited', file: 'compiler/dist/scan/deps.js', from: 'checker.isTupleType(type)', to: 'false' },
  { name: 'an operation inherited', file: 'compiler/dist/scan/operations.js', from: 'if (above)', to: 'if (false)' },
  dropped('extends Repository<T>', 'entry.extends ?'),
  dropped('a view, Crud<PostPublic>', 'h.outputOverride ?'),
  dropped('a surface', 'h.surface ?'),
  dropped('an abstract class', 'p.abstract ?'),
  dropped('implements Partial<T>', 'p.implements?.length ?'),
  dropped("a door link's answers", 'p.answers ?'),
  dropped("a collector's refusals", 'c.refuses ?'),
  dropped("a computed field's type", 'typed.length ?'),
  { name: 'a seed', file: emitted, from: 'if (frond.seeds.length)', to: 'if (false)' },
  { name: 'an extension', file: emitted, from: 'if (frond.extensions?.length)', to: 'if (false)' },
  { name: 'a class exported after', file: 'compiler/dist/scan/TypeProgram.js', from: 'ts.isExportAssignment(stmt)', to: 'false' },
  { name: 'surfaces:', file: 'core/dist/descriptor/surface.js', from: 'frond.surfaces ?? {}', to: '{}' },
  { name: 'an operation sent to another handler', file: 'core/dist/operation/EffectiveOperationModel.js', from: 'override?.handlerName', to: 'undefined' },
  { name: "[Post, 'title'] by hand", file: 'core/dist/frond/DeclaredOperation.js', from: 'field: {', to: 'lost: {' },
  { name: 'errors by hand', file: 'core/dist/frond/DeclaredOperation.js', from: 'operation.errors ?', to: 'false ?' },
  { name: 'a description by hand', file: 'core/dist/frond/DeclaredOperation.js', from: 'operation.description ?', to: 'false ?' },
  { name: 'frond.config.ts', file: emitted, from: 'if (config)', to: 'if (false)' },
];
