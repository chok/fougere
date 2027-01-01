import type User from '../entities/User.js';

const ada = { id: 'u1', name: 'Ada', password: 'private', since: '2026' } as User;

export default class UserHandler {
  async findEither(): Promise<{ user: User } | { users: User[] }> {
    return { user: ada };
  }
  async findNames(): Promise<{ names: string[] } | { count: number }> {
    return { count: 1 };
  }
}
