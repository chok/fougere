import { describe, it, expect } from 'vitest';
import { Shapes, entity, primary, text, bool, optional } from '@fougere/schema';
import { dialects, Table } from '@fougere/adapter-sql';
import { AuthUser } from '../src/entity/AuthUser.js';
import { AuthVerification } from '../src/entity/AuthVerification.js';
import { accountOf } from '../src/entity/AuthAccount.js';
import { sessionOf } from '../src/entity/AuthSession.js';

const AuthSession = sessionOf(AuthUser);
const AuthAccount = accountOf(AuthUser);

describe('AuthUser', () => {
  it('matches better-auth user shape', () => {
    const fields = AuthUser.getFields();
    expect(Object.keys(fields).sort()).toEqual(
      ['createdAt', 'email', 'emailVerified', 'id', 'image', 'name', 'updatedAt'].sort(),
    );
    expect(fields.id.role?.primary).toBe(true);
    expect(Shapes.isNullable(fields.email.shape)).toBe(false);
    expect(fields.emailVerified.shape?.type).toBe('boolean');
    expect(Shapes.isNullable(fields.image.shape)).toBe(true);
  });
});

describe('AuthSession', () => {
  it('has token + expiresAt + ipAddress + userAgent', () => {
    const fields = AuthSession.getFields();
    expect('token' in fields).toBe(true);
    expect('expiresAt' in fields).toBe(true);
    expect('ipAddress' in fields).toBe(true);
    expect('userAgent' in fields).toBe(true);
    expect(Shapes.isNullable(fields.ipAddress!.shape)).toBe(true);
  });

  it('id is single primary key', () => {
    const fields = AuthSession.getFields();
    expect(fields.id!.role?.primary).toBe(true);
  });
});

describe('AuthAccount', () => {
  it('has single id PK and accountId/providerId pair', () => {
    const fields = AuthAccount.getFields();
    expect(fields.id!.role?.primary).toBe(true);
    expect(fields.accountId!.role?.primary).toBeFalsy();
    expect(fields.providerId!.role?.primary).toBeFalsy();
  });

  it('exposes separate token columns and password slot', () => {
    const fields = AuthAccount.getFields();
    expect('accessToken' in fields).toBe(true);
    expect('refreshToken' in fields).toBe(true);
    expect('idToken' in fields).toBe(true);
    expect('password' in fields).toBe(true);
    expect(Shapes.isNullable(fields.accessToken!.shape)).toBe(true);
    expect(Shapes.isNullable(fields.password!.shape)).toBe(true);
  });
});

describe('AuthVerification', () => {
  it('matches better-auth verification shape', () => {
    const fields = AuthVerification.getFields();
    expect(Object.keys(fields).sort()).toEqual(
      ['createdAt', 'expiresAt', 'id', 'identifier', 'updatedAt', 'value'].sort(),
    );
  });
});

// ─── sessionOf, accountOf — the FK follows the resolved User, not AuthUser ─────────
//
// `ref()` fixes its target at field-declaration time (packages/adapter/sql's
// `referenceFor` reads `target.name` to derive the FK table when the target
// isn't part of the same generation batch — see its doc comment). Rendering
// each entity's DDL standalone (bare `Table`, no batch) isolates exactly
// that: which class `userId` actually points at.

class Member extends entity({
  id: primary(),
  name: text(),
  email: text(),
  emailVerified: bool(),
  image: optional(text()),
}) {}

describe('sessionOf, accountOf — FK target', () => {
  it("session.user_id references the app's own User table when one is provided", () => {
    const AuthSession = sessionOf(Member);
    const sql = new Table('sessions', AuthSession).createSQL(dialects.pg);
    expect(sql).toContain('references "members" ("id")');
    expect(sql).not.toContain('"users"');
  });

  it("account.user_id references the app's own User table when one is provided", () => {
    const AuthAccount = accountOf(Member);
    const sql = new Table('accounts', AuthAccount).createSQL(dialects.pg);
    expect(sql).toContain('references "members" ("id")');
    expect(sql).not.toContain('"users"');
  });

  it('falls back to the default user, named for the model better-auth writes', () => {
    expect(new Table('sessions', AuthSession).createSQL(dialects.pg)).toContain(
      'references "users" ("id")',
    );
    expect(new Table('accounts', AuthAccount).createSQL(dialects.pg)).toContain(
      'references "users" ("id")',
    );
  });
});
