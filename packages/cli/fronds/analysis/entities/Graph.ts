import { entity, bool, number, optional, text } from '@fougere/schema';

export default class Graph extends entity({
  root: optional(
    text({
      description: 'Project to read. Default: the one around the current directory',
    }),
  ),
  minEntities: number({
    default: 6,
    description: 'Minimum entities before suggesting split',
  }),
  json: bool({
    default: false,
    description: 'Print the report as JSON, with nothing else on stdout',
  }),
}) {}
