/** One way to make Fougere misread a form: the built file, and what is replaced in it. */
export interface Break {
  name: string;
  file: string;
  from: string;
  to: string;
}

const emitted = 'compiler/dist/scan/appOptions.js';
const dropped = (name: string, from: string): Break => ({ name, file: emitted, from, to: from.replace(/^\S+/, 'false') });

/** Every form a project may be written with, misread once. */
export const breaks: Break[] = [
  { name: 'Fact<T>', file: 'core/dist/module/fact/sources.js', from: "announcedIn(param, 'Fact')", to: 'undefined' },
  { name: 'Pipe<T>', file: 'core/dist/module/fact/sources.js', from: "announcedIn(param, 'Pipe')", to: 'undefined' },
  { name: 'State', file: 'core/dist/module/state/source.js', from: "=== 'State'", to: "=== ''" },
  { name: 'ListOptions', file: 'core/dist/bindingPlan.js', from: "=== 'ListOptions'", to: "=== ''" },
  { name: 'InvocationContext', file: 'core/dist/bindingPlan.js', from: "=== 'InvocationContext'", to: "=== ''" },
  { name: 'Page<T>', file: 'core/dist/wire/OperationContract.js', from: "inner.name === 'Page'", to: 'false' },
  { name: 'ListResult<T>', file: 'core/dist/wire/OperationContract.js', from: "inner.name === 'ListResult'", to: 'false' },
  { name: 'T[]', file: 'core/dist/wire/OperationContract.js', from: 'inner.array', to: 'false' },
  { name: 'T | undefined answered', file: 'core/dist/wire/OperationContract.js', from: 'inner.nullable || inner.undefined', to: 'false' },
  { name: 'a number parameter', file: 'core/dist/bindingPlan.js', from: "typeName === 'number'", to: 'false' },
  { name: 'a boolean parameter', file: 'core/dist/bindingPlan.js', from: "typeName === 'boolean'", to: 'false' },
  { name: 'an optional parameter', file: 'core/dist/bindingPlan.js', from: 'optional: param.optional ?? false', to: 'optional: false' },
  { name: "Post['title'], the field's rules", file: 'core/dist/bindingPlan.js', from: '...(field && { field }), ', to: '' },
  { name: 'Primary<T>, the row designated', file: 'compiler/dist/scan/contract.js', from: ', identifies: designated.entity', to: '' },
  { name: 'Create<T>, what a request sends', file: 'compiler/dist/scan/typeRef.js', from: ', sent: true', to: '' },
  { name: 'Update<T>', file: 'compiler/dist/scan/typeRef.js', from: "kind === 'update'", to: 'false' },
  { name: 'a collected parameter', file: 'core/dist/module/collector/source.js', from: 'collectorTypeNames.has(typeName)', to: 'false' },
  { name: 'an inherited constructor', file: 'compiler/dist/scan/handler-parser.js', from: ': inheritedConstructorParams(cls, checker)', to: ': []' },
  { name: 'several storages inherited', file: 'compiler/dist/scan/handler-parser.js', from: 'checker.isTupleType(type)', to: 'false' },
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
