import { entity, optional, text } from '@fougere/schema';

export default class Completion extends entity({
  shell: optional(text({ description: 'zsh or bash. Default: the one running' })),
}) {}
