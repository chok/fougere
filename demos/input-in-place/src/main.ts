/**
 * An input written where it is used, and judged like an entity.
 *
 * `InviteHandler.send` takes an object type, not a class. TypeScript erases it; the scan writes it
 * into `.fougere/fronds.generated.ts` as a card, the JSON Schema an entity travels as, which every
 * door below judges by.
 */
import { answer } from '@fougere/app/answer';
import { bootApp } from '@fougere/defaults';

const app = await bootApp(new URL('..', import.meta.url).pathname);
const asked = async (path: string, body?: unknown) => {
  const request = new Request(
    `http://localhost${path}`,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        },
  );

  return (await answer(app, request))!;
};
const say = async (what: string, body: unknown) => {
  const response = await asked('/api/team/invites/send', body);
  const read = (await response.json()) as { message: string } | string;
  console.log(
    `  ${what.padEnd(34)} ${response.status}  ${typeof read === 'string' ? read : read.message}`,
  );
};

const invite = { email: 'ada@example.com', role: 'reader', teams: [{ name: 'core' }] };

console.log('\n  POST /api/team/invites/send\n');
await say('what the type says', invite);
await say('a date, read as a Date', { ...invite, until: '2027-03-01T00:00:00Z' });
await say('no email', { ...invite, email: undefined });
await say('an email that is not one', { ...invite, email: 'ada' });
await say('a role out of the union', { ...invite, role: 'admin' });
await say('a property the type has not', { ...invite, zip: 75011 });
await say('a team with no name', { ...invite, teams: [{ lead: true }] });

const document = (await (await asked('/api/openapi.json')).json()) as {
  components: { schemas: Record<string, object> };
};
console.log('\n  what OpenAPI publishes of it: SendInput\n');
console.log(
  JSON.stringify(document.components.schemas.SendInput, null, 2).replace(/^/gm, '  '),
);

const graphql = await asked('/graphql', {
  query: 'mutation($input: SendTeamInviteInput!) { send(input: $input) }',
  variables: { input: { ...invite, role: 'writer' } },
});
console.log('\n  the same, by GraphQL\n');
console.log(`  ${JSON.stringify(await graphql.json())}\n`);

await app.dispose();
