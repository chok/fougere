/** One way to make Fougere misread a form: the built file, and what is replaced in it. */
export interface Break {
  name: string;
  file: string;
  from: string;
  to: string;
}

const reader = 'compiler/dist/type/TypeReader.js';
const emitted = 'compiler/dist/statement/FrondWriter.js';
const dropped = (name: string, from: string): Break => ({
  name,
  file: emitted,
  from,
  to: 'undefined',
});

/** A type whose marker is gone, scanned or written by hand. */
const unmarked = (name: string): Break => ({
  name,
  file: 'core/dist/extension/Markers.js',
  from: `['${name}',`,
  to: `['No${name}',`,
});

/** Every form a project may be written with, misread once. */
export const breaks: Break[] = [
  unmarked('Event'),
  unmarked('State'),
  unmarked('ListOptions'),
  unmarked('InvocationContext'),
  unmarked('Page'),
  unmarked('ListResult'),
  {
    name: 'T[]',
    file: reader,
    from: 'isArrayTypeNode(node)',
    to: 'isNamedTupleMember(node)',
  },
  {
    name: 'an object written in place',
    file: reader,
    from: 'isTypeLiteralNode(node)',
    to: 'isNamedTupleMember(node)',
  },
  {
    name: 'an object answered in place',
    file: reader,
    from: 'object ? await this.shapeReader.schema(object.node, object.typeArguments) ?? type : type',
    to: 'type',
  },
  { name: 'a choice of words', file: reader, from: 'words && node', to: 'false && node' },
  {
    name: 'an optional property in place',
    file: 'compiler/dist/type/ShapeReader.js',
    from: '!member.questionToken',
    to: 'true',
  },
  { name: 'T | undefined', file: reader, from: 'node.types.some(isAbsent)', to: 'false' },
  { name: 'T | null', file: reader, from: 'node.types.some(isNull)', to: 'false' },
  {
    name: 'an alias of the project',
    file: reader,
    from: '!ts.isTypeAliasDeclaration(declaration)',
    to: 'true',
  },
  { name: 'a generic of a base', file: reader, from: 'if (argument)', to: 'if (false)' },
  {
    name: 'a type TypeScript infers',
    file: 'compiler/dist/operation/HandlerMethod.js',
    from: 'signature && types.nodeOf',
    to: 'false && types.nodeOf',
  },
  { name: 'Partial<T>', file: reader, from: "utility === 'Partial'", to: 'false' },
  {
    name: 'Pick<T> and Omit<T>',
    file: reader,
    from: "utility === 'Pick'",
    to: "utility === 'Omit'",
  },
  {
    name: 'a number or a boolean parameter',
    file: 'core/dist/frond/WrittenType.js',
    from: 'ofShape({ type }, type)',
    to: 'ofShape({}, type)',
  },
  {
    name: 'an optional parameter',
    file: 'core/dist/frond/WrittenParam.js',
    from: 'const { nullable, optional = false } = this.written',
    to: 'const { nullable } = this.written, optional = false',
  },
  {
    name: "Post['title'], the field's rules",
    file: reader,
    from: 'isIndexedAccessTypeNode(node)',
    to: 'isNamedTupleMember(node)',
  },
  unmarked('Primary'),
  unmarked('Create'),
  unmarked('Update'),
  {
    name: 'a collected parameter',
    file: 'core/dist/frond/WrittenType.js',
    from: 'collected.has(',
    to: '!collected.has(',
  },
  {
    name: 'an inherited constructor',
    file: 'compiler/dist/source/ConstructorDependencies.js',
    from: 'own ?? this.inheritedParameters(declaration)',
    to: 'own ?? []',
  },
  {
    name: 'several storages inherited',
    file: 'compiler/dist/source/ConstructorDependencies.js',
    from: 'checker.isTupleType(type)',
    to: 'false',
  },
  {
    name: 'an operation inherited',
    file: 'compiler/dist/operation/HandlerOperations.js',
    from: 'parent ? this',
    to: 'false ? this',
  },
  {
    name: 'extends Repository<T>',
    file: emitted,
    from: 'entry.extends && ',
    to: 'undefined && ',
  },
  {
    name: 'a view, Crud<PostPublic>',
    file: 'core/dist/prefab/Extended.js',
    from: 'args.length === 1',
    to: 'args.length === 0',
  },
  {
    name: 'a generic two classes up',
    file: 'compiler/dist/source/Heritage.js',
    from: 'current = parent;',
    to: 'current = undefined;',
  },
  {
    name: 'a generic passed up, Mirror<T>',
    file: 'compiler/dist/source/Heritage.js',
    from: 'if (argument)',
    to: 'if (false)',
  },
  dropped('a surface', 'this.json(handler.surface)'),
  dropped('an abstract class', 'this.json(provider.abstract)'),
  dropped('a generic service, Recent<T>', 'this.json(provider.generics)'),
  {
    name: 'a link in front of a facade',
    file: 'compiler/dist/frond/FrondScan.js',
    from: 'one.isClass || one.isPartial',
    to: 'one.isClass',
  },
  {
    name: 'a view asked of a repository',
    file: 'core/dist/wire/Dependency.js',
    from: 'READS_ROWS.has(type)',
    to: 'false',
  },
  {
    name: 'a generic service by hand',
    file: 'core/dist/wire/Dependency.js',
    from: 'args.get(dependency) ??',
    to: '',
  },
  dropped('implements Partial<T>', 'this.json(provider.implements)'),
  dropped("a door link's answers", 'this.json(provider.answers)'),
  dropped(
    "a collector's refusals",
    'collector.errors && this.writerOf(collector).errorsByMethod(collector.errors)',
  ),
  {
    name: "a computed field's type",
    file: emitted,
    from: 'fields.length > 0',
    to: 'false',
  },
  {
    name: 'a seed',
    file: emitted,
    from: "this.list('seeds', frond.seeds",
    to: "this.list('seeds', []",
  },
  {
    name: 'an extension',
    file: emitted,
    from: "this.list('extensions', frond.extensions ?? []",
    to: "this.list('extensions', []",
  },
  {
    name: 'a class exported after',
    file: 'compiler/dist/source/ScannedClass.js',
    from: 'ts.isExportAssignment(one)',
    to: 'false',
  },
  {
    name: 'surfaces:',
    file: 'core/dist/descriptor/Frond.js',
    from: 'this.surfaces ?? {}',
    to: '{}',
  },
  {
    name: 'an operation sent to another handler',
    file: 'core/dist/operation/OperationResolution.js',
    from: 'this.override?.handlerName',
    to: 'undefined',
  },
  {
    name: "[Post, 'title'] by hand",
    file: 'core/dist/frond/WrittenType.js',
    from: 'field: { entity: entity.name, name }, ',
    to: '',
  },
  {
    name: 'errors by hand',
    file: 'core/dist/frond/WrittenOperation.js',
    from: 'errors ?',
    to: 'false ?',
  },
  {
    name: 'a description by hand',
    file: 'core/dist/frond/WrittenOperation.js',
    from: 'description ?',
    to: 'false ?',
  },
  {
    name: 'a parameter on the card',
    file: 'core/dist/boot/AppCard.js',
    from: 'binding.map((bound)',
    to: '[].map((bound)',
  },
  { name: 'frond.config.ts', file: emitted, from: 'config ?', to: 'false ?' },
];
