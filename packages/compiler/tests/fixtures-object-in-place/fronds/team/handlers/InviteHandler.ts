import Member from '../entities/Member.js';

type Role = 'reader' | 'writer';
type Asked = { email: Member['email']; role?: Role };

export default class InviteHandler {
  async send(input: {
    email: Member['email'];
    role: Role;
    seats?: number;
    until?: Date;
    note: string | null;
    teams: { name: string; size?: number }[];
    limits?: Record<string, number>;
  }) {
    return { ...input, until: input.until instanceof Date ? 'a Date' : input.until };
  }

  /** The same, named. */
  async ask(input: Asked) { return input.role ?? 'reader'; }

  async notify(input: { done: () => void }) { return typeof input; }
}
