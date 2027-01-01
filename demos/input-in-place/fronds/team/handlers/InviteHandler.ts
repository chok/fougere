import type Member from '../entities/Member.js';

export default class InviteHandler {
  /** The roles somebody may be invited as. */
  async listRoles(): Promise<string[]> {
    return ['reader', 'writer'];
  }

  /** Invites somebody. The type of `input` is the whole contract: no entity is written for it. */
  async send(input: {
    email: Member['email'];
    role: 'reader' | 'writer';
    until?: Date;
    teams: { name: string; lead?: boolean }[];
  }): Promise<string> {
    const until = input.until ? ` until ${input.until.getFullYear()}` : '';

    return `${input.email} is invited as ${input.role}${until}, in ${input.teams.map((team) => team.name).join(', ')}`;
  }
}
