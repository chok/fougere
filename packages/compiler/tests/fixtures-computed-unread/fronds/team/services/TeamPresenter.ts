import { Present } from '@fougere/core';
import type Team from '../entities/Team.js';
import type User from '../entities/User.js';

export default class TeamPresenter extends Present<Team> {
  lead(teams: Team[]): (User | Team)[] {
    return teams;
  }
}
