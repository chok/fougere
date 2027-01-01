import type User from '../entities/User.js';
import type { UserCard } from '../entities/User.js';

interface Team {
  name: string;
  members: User[];
  lead?: User;
}

const ada = { id: 'u1', name: 'Ada', password: 'private', since: '2026' } as User;

export default class UserHandler {
  async findBoth(): Promise<{ user: User; count: number }> {
    return { user: ada, count: 1 };
  }
  async findTeam(): Promise<Team> {
    return { name: 'core', members: [ada], lead: ada };
  }
  async listPairs(): Promise<{ left: User; right: User | null }[]> {
    return [{ left: ada, right: null }];
  }
  async findInferred() {
    return { deep: { user: ada }, at: new Date('2026-12-14T00:00:00Z') };
  }
  async findCard(): Promise<{ card: UserCard }> {
    return { card: ada };
  }
}
