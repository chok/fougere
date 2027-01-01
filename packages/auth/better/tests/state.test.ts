import { describe, it, expect } from 'vitest';
import { InputValidator, Shapes } from '@fougere/schema';
import { betterAuth } from '../src/index.js';

describe('what a signed-in call carries', () => {
  const auth = betterAuth({ secret: 'x'.repeat(32) });
  const { state } = auth.extensions![0]!.extension;

  it('is a frond, and its extension rises wherever that frond is served', () => {
    expect(auth.name).toBe('auth');
    expect(auth.extensions?.map((entry) => entry.name)).toEqual(['auth']);
  });

  it('declares the user and the session, and the session without its token', () => {
    expect(Object.keys(state ?? {})).toEqual(['user', 'session']);
    const session = Shapes.withoutNull(state!.session!.shape);
    expect(
      session?.type === 'object' && Object.keys(session.properties ?? {}),
    ).not.toContain('token');
  });

  it('rebuilds the dates a session crossed a process with', () => {
    const judged = new InputValidator(state!, { byServer: true }).validate({
      user: {
        id: 'u1',
        name: 'Ada',
        email: 'ada@example.com',
        emailVerified: true,
        createdAt: '2026-09-23T00:00:00.000Z',
        updatedAt: '2026-09-23T00:00:00.000Z',
      },
      session: {
        id: 's1',
        userId: 'u1',
        expiresAt: '2026-10-23T00:00:00.000Z',
        createdAt: '2026-09-23T00:00:00.000Z',
        updatedAt: '2026-09-23T00:00:00.000Z',
      },
    });

    expect(
      judged.success && (judged.data.session as { expiresAt: unknown }).expiresAt,
    ).toBeInstanceOf(Date);
  });
});
