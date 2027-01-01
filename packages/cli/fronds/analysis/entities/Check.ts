import { entity, bool, optional, text } from '@fougere/schema';

export default class Check extends entity({
  root: optional(
    text({
      description: 'Project to read. Default: the one around the current directory',
    }),
  ),
  json: bool({
    default: false,
    description: 'Print the report as JSON, with nothing else on stdout',
  }),
}) {}
