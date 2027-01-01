import Member from '../entities/Member.js';

type Role = 'reader' | 'writer';
interface Dated {
  since: Date;
  note?: string;
}
interface Page<T> extends Dated {
  note: string;
  rows: T[];
  size: Size;
}
interface Size {
  width: number;
}
type Tree = { name: string; children: Tree[] };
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
  async ask(input: Asked) {
    return input.role ?? 'reader';
  }

  async print(input: Page<{ title: string }>) {
    return `${input.note} ${input.since.getFullYear()} ${input.rows.map((row) => row.title).join()} ${input.size.width}`;
  }

  async findAll(role: Role, size?: 1 | 2) {
    return `${role} ${size ?? 0}`;
  }

  async greet({ email, role = 'reader' }: Asked, size?: number) {
    return `${email} ${role} ${size ?? 0}`;
  }

  async plant(input: Tree) {
    return input.name;
  }

  async notify(input: { done: () => void }) {
    return typeof input;
  }
}
