import type { Entity } from '../../entity/Entity.js';
import { isObject } from '../../lib/utils.js';
import { Shapes, type Shape } from '../shape/Shape.js';
import type { ValidationError } from '../../lib/ValidationError.js';
import { Format, type Accepted } from '../../lib/Format.js';
import { ON_DELETE, RELATION_KINDS } from './Relation.js';

/**
 * What a field is for its entity: its key, unique, indexed, or a relation.
 * Ex: `Role.of(field).primary`.
 */
export class Role {
  static readonly format = Format.of('axis/role')
    .key('primary', Format.flag)
    .key('index', Format.flag)
    .key('unique', Format.flag)
    .key(
      'relation',
      Format.of()
        .key('to', Format.anything.as<() => Entity>())
        .key('kind', Format.tokens(RELATION_KINDS))
        .key('onDelete', Format.tokens(ON_DELETE))
        .needs('to', 'kind')
        .closed(),
    )
    .closed();

  static refusals(value: unknown, declaration: Record<string, unknown> = {}): ValidationError[] {
    const { lifecycle } = declaration;
    const role = Role.of({ role: isObject(value) ? (value as RoleRules) : undefined });
    const errors: ValidationError[] = [];
    const relation = isObject(value) ? value.relation : undefined;

    if (isObject(relation) && 'to' in relation && typeof relation.to !== 'function')
      errors.push({
        path: ['role', 'relation', 'to'],
        message: 'Expected a function returning the target entity, such as () => Post',
      });

    if (role.primary && Shapes.isNullable(declaration.shape as Shape))
      errors.push({
        path: ['role', 'primary'],
        message: 'A primary key cannot be null',
      });

    if (role.relation?.kind === 'many' && (role.unique || role.index))
      errors.push({
        path: ['role', role.unique ? 'unique' : 'index'],
        message: 'many() has no column of its own, so it cannot be unique or indexed',
      });

    if (role.relation?.kind === 'many' && isObject(lifecycle) && isObject(lifecycle.create) && 'value' in lifecycle.create)
      errors.push({ path: ['lifecycle', 'create'], message: 'many() has no column of its own, so it takes no default' });

    return errors;
  }

  readonly primary: boolean;
  readonly unique: boolean;
  readonly index: boolean;
  readonly relation: RoleRules['relation'];

  private constructor({ primary = false, unique = false, index = false, relation }: RoleRules = {}) {
    this.primary = primary;
    this.unique = unique;
    this.index = index;
    this.relation = relation;
  }

  static admitsAbsence(field: { role?: RoleRules }): boolean {
    return this.of(field).relation?.kind === 'many';
  }

  static of(field: { role?: RoleRules }): Role {
    return new Role(field.role);
  }
}

export type RoleRules = Accepted<typeof Role.format>;

declare module '../../FougereFieldAxes.js' {
  interface FougereFieldAxes {
    readonly role?: RoleRules;
  }
}
