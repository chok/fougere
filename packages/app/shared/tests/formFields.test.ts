import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  Card,
  entity,
  primary,
  text,
  email,
  url,
  number,
  bool,
  date,
  created,
  oneOf,
  ref,
  many,
  optional,
  writeOnly,
  nullable,
} from '@fougere/schema';
import { EntityForm } from '../src/form/EntityForm.js';
import { ConflictError, ValidationFailedError } from '@fougere/core/contract';
import { Choices } from '../src/form/Choices.js';
import { Submission } from '../src/form/Submission.js';
import { EntityTable } from '../src/form/EntityTable.js';

class Author extends entity({
  id: primary(),
  password: writeOnly(text()),
  name: text(),
}) {}
class Tag extends entity({ code: primary(), weight: number() }) {}

class Article extends entity({
  id: primary(),
  title: text({ min: 1, max: 200 }),
  views: number({ min: 0 }),
  published: bool(),
  status: oneOf('draft', 'live'),
  secret: writeOnly(text()),
  subtitle: optional(text()),
  contact: email(),
  source: url(),
  publishAt: date(),
  authorId: ref(Author),
  tagId: ref(Tag),
  createdAt: created(),
}) {}

describe('EntityForm.fields — membership and axes', () => {
  const fields = new EntityForm(Article).fields;
  const byName = Object.fromEntries(fields.map((f) => [f.name, f]));

  it('membership follows the io projection: no primary, no managed timestamp', () => {
    expect(Object.keys(byName)).not.toContain('id');
    expect(Object.keys(byName)).not.toContain('createdAt');
  });

  it('a write-only field enters the form (it is input, never output)', () => {
    expect(byName.secret).toBeDefined();
  });

  it('requiredness comes from the lifecycle axis', () => {
    expect(byName.title!.required).toBe(true);
    expect(byName.subtitle!.required).toBe(false);
  });

  it('controls derive from the shape', () => {
    expect(byName.title!.control).toBe('text');
    expect(byName.views!.control).toBe('number');
    expect(byName.published!.control).toBe('boolean');
    expect(byName.status!.control).toBe('select');
    expect(byName.status!.options).toEqual(['draft', 'live']);
    // A format the browser has a type for is a control of its own. Before this, an
    // email field came out as `text` and the page typed `type="email"` by hand —
    // spelling a second time what the card already said.
    expect(byName.contact!.control).toBe('email');
    expect(byName.source!.control).toBe('url');
    expect(byName.publishAt!.control).toBe('date');
  });

  it('a reference chooses among its target rows, named by the first text they show', () => {
    expect(byName.authorId!.control).toBe('reference');
    // `password` comes first and is text, but a choice is read by whoever fills the form.
    expect(byName.authorId!.reference).toEqual({
      to: 'author',
      key: 'id',
      label: 'name',
    });
    expect(byName.authorId!.attrs).toEqual({ required: true });
  });

  it('a reference whose target shows no text is named by its key', () => {
    expect(byName.tagId!.reference).toEqual({ to: 'tag', key: 'code', label: 'code' });
  });

  it('labels are convention keys — the schema carries no display text', () => {
    expect(byName.title!.labelKey).toBe('article.title');
    expect(byName.title!.label).toBe('Title');
  });
});

describe('a field admitting null — no choice is the answer', () => {
  class Draft extends entity({
    id: primary(),
    title: text(),
    editorId: nullable(ref(Author)),
  }) {}
  const editor = new EntityForm(Draft).fields.find((field) => field.name === 'editorId')!;

  it('is not required, so the empty choice can be taken', () => {
    expect(editor.required).toBe(false);
    expect(editor.attrs?.required).toBeUndefined();
  });

  it('sends null for an empty control where another field would be absent', () => {
    expect(new EntityForm(Draft).payload({ title: '', editorId: '' })).toEqual({
      editorId: null,
    });
    expect(new EntityForm(Draft).payload({ title: 'a', editorId: undefined })).toEqual({
      title: 'a',
      editorId: null,
    });
    expect(
      Draft.validate({ title: 'a', ...new EntityForm(Draft).payload({ editorId: '' }) })
        .success,
    ).toBe(true);
  });
});

describe('EntityForm.payload — an empty control is an absent value', () => {
  it('drops empty strings and undefined, keeps everything else — an optional field empties to null', () => {
    expect(
      new EntityForm(Article).payload({
        title: 'a',
        contact: '',
        subtitle: '',
        views: 0,
        published: false,
        secret: undefined,
      }),
    ).toEqual({ title: 'a', subtitle: null, views: 0, published: false });
  });

  it('restores a number the browser handed back as a string, and nothing else', () => {
    expect(new EntityForm(Article).payload({ views: '12', title: '12' })).toEqual({
      views: 12,
      title: '12',
    });
  });

  it('leaves what does not read as a number for the judge to refuse by name', () => {
    expect(new EntityForm(Article).payload({ views: 'abc' })).toEqual({ views: 'abc' });
    expect(
      Article.validate({ ...new EntityForm(Article).payload({ views: 'abc' }) }).success,
    ).toBe(false);
  });
});

describe('a day and an hour typed without a zone', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('are those of who types them, and reach the judge as an instant', () => {
    vi.stubEnv('TZ', 'America/New_York');
    const payload = new EntityForm(Article).payload({ publishAt: '2026-12-24T09:30' });

    expect(payload).toEqual({ publishAt: '2026-12-24T14:30:00.000Z' });
    expect(Article.pick('publishAt').validate(payload).success).toBe(true);
  });

  it('leave alone what already names its zone, a text field, and a day that does not exist', () => {
    const values = { publishAt: '2026-12-24T09:30:00.000Z', title: '2026-12-24T09:30' };

    expect(new EntityForm(Article).payload(values)).toEqual(values);
    expect(new EntityForm(Article).payload({ publishAt: '2026-19-24T09:30' })).toEqual({
      publishAt: '2026-19-24T09:30',
    });
  });
});

describe('a set of numbers', () => {
  class Turn extends entity({ id: primary(), angle: oneOf(0, 90, 180, 270) }) {}
  const [angle] = new EntityForm(Turn).fields;

  it('is a select over its members, not a free number input', () => {
    expect(angle).toMatchObject({
      name: 'angle',
      control: 'select',
      options: [0, 90, 180, 270],
    });
  });

  it('reaches the judge as the number its option stood for', () => {
    expect(Turn.validate(new EntityForm(Turn).payload({ angle: '90' })).success).toBe(
      true,
    );
  });
});

describe('EntityForm.errorsByField — local validator and wire validator share the shape', () => {
  it('indexes by first path segment, keeps the first message per field', () => {
    const local = (
      Article as never as {
        validate(i: unknown): {
          success: false;
          errors: { path: string[]; message: string }[];
        };
      }
    ).validate({
      views: 1,
      published: true,
      status: 'draft',
      secret: 'x',
      authorId: 'a1',
    });
    expect(local.success).toBe(false);
    const byField = EntityForm.errorsByField(local.errors);
    expect(byField.title).toBeTruthy();
    expect(Object.keys(byField)).not.toContain('subtitle');
  });
});

describe('declared defaults', () => {
  class Doc extends entity({
    id: primary(),
    title: text(),
    visibility: oneOf('public', 'private', { default: 'public' }),
    createdAt: created(),
  }) {}

  const fields = new EntityForm(Doc).fields;
  const by = (n: string) => fields.find((f) => f.name === n)!;

  it('carries the literal a field is born with', () => {
    expect(by('visibility').default).toBe('public');
  });

  it('carries nothing for a field whose value is decided at write time', () => {
    // `created()` is `lifecycle.create = 'now'` — a rule with no literal to show.
    // (It is server-owned anyway, so it never reaches a form.)
    expect(by('title').default).toBeUndefined();
    expect(fields.map((f) => f.name)).not.toContain('createdAt');
  });

  it('a declared default does not make the field required', () => {
    // The create rule answers the absence — that is what `required: false` means.
    expect(by('visibility').required).toBe(false);
    expect(by('title').required).toBe(true);
  });
});

describe('EntityForm.fields — what the browser enforces, under the names it knows', () => {
  const byName = Object.fromEntries(
    new EntityForm(Article).fields.map((f) => [f.name, f]),
  );

  it('carries a string field bounds as minLength/maxLength', () => {
    expect(byName.title!.attrs).toEqual({ required: true, minLength: 1, maxLength: 200 });
  });

  it('carries a number field bound as min, and omits the one not stated', () => {
    expect(byName.views!.attrs).toEqual({ type: 'number', required: true, min: 0 });
  });

  it('names the type a format has, so the page states no rule of its own', () => {
    // The whole point: `type="email"` used to be typed by hand in the page, next to a
    // card that already said `format: 'email'`. The browser checks it live, per field.
    expect(byName.contact!.attrs).toEqual({ type: 'email', required: true });
    expect(byName.source!.attrs).toEqual({ type: 'url', required: true });
  });

  it('emits no `required` when the lifecycle answers the absence', () => {
    // Absence emits nothing rather than `required="false"` — a browser reads presence.
    expect(byName.subtitle!.attrs).toBeUndefined();
  });

  it('gives a date the control of a day and an hour, whose seconds are kept', () => {
    expect(byName.publishAt!.attrs).toEqual({
      type: 'datetime-local',
      step: 'any',
      required: true,
    });
  });

  it('gives a checkbox no `required`: there it would mean "must be checked"', () => {
    // The shape says the value must be SUPPLIED, and `false` is a value.
    expect(byName.published!.attrs).toBeUndefined();
  });

  it('leaves an enum to `options` — a select is not an input', () => {
    expect(byName.status!.attrs).toEqual({ required: true });
    expect(byName.status!.options).toEqual(['draft', 'live']);
  });
});

describe('EntityTable — the dual', () => {
  const columns = new EntityTable(Article).columns;
  const byName = Object.fromEntries(columns.map((c) => [c.name, c]));

  it('membership is the OTHER io projection: the key and the stamp are columns', () => {
    // What a form excludes because a client may not supply it, a list shows.
    expect(byName.id).toBeDefined();
    expect(byName.createdAt).toBeDefined();
  });

  it('a write-only field is not a column (it is input, never output)', () => {
    expect(byName.secret).toBeUndefined();
  });

  it('renders derive from the shape, and a closed set prints as its value', () => {
    expect(byName.title!.render).toBe('text');
    expect(byName.views!.render).toBe('number');
    expect(byName.published!.render).toBe('boolean');
    expect(byName.publishAt!.render).toBe('date');
    expect(byName.status!.render).toBe('text');
  });

  it('a reference is a link, and names the facade it points at', () => {
    expect(byName.authorId!.render).toBe('link');
    expect(byName.authorId!.to).toBe('author');
  });

  it('a collection is no column: a cell holds one value', () => {
    class Tag extends entity({ id: primary(), label: text() }) {}
    class Post extends entity({ id: primary(), tags: many(Tag) }) {}
    expect(new EntityTable(Post).columns.map((c) => c.name)).toEqual(['id']);
  });

  it('the label convention is the form’s, spelled once', () => {
    expect(byName.title!.labelKey).toBe('article.title');
    expect(byName.title!.label).toBe('Title');
  });

  it('works on an entity rebuilt from the card — the back-office case', () => {
    // A page reads `rpc.discover`, not the class: what a remote frond serves has no
    // constructor here. The reference survives the trip as its target's name.
    const rebuilt = Card.fromSchema(Article as never, 'article').toSchema();
    const cols = Object.fromEntries(
      new EntityTable(rebuilt).columns.map((c) => [c.name, c]),
    );
    expect(Object.keys(cols)).toEqual(Object.keys(byName));
    expect(cols.authorId).toEqual({ ...byName.authorId });
    expect(cols.publishAt!.render).toBe('date');
  });
});

describe('EntityForm.opening', () => {
  class Ranked extends entity({
    id: primary(),
    rank: optional(number({ default: 5 })),
  }) {}
  const form = new EntityForm(Ranked);

  it('opens an edited row on its `null`, never on the default', () => {
    expect(form.opening({ id: '1', rank: null })).toEqual({ rank: null });
  });

  it('opens a new row on the default', () => {
    expect(form.opening()).toEqual({ rank: 5 });
    expect(form.opening({})).toEqual({ rank: 5 });
  });
});

describe('a form that edits a row', () => {
  const form = new EntityForm(Article);
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('opens a date as its control writes it, in the zone of who reads it', () => {
    vi.stubEnv('TZ', 'America/New_York');

    expect(form.opening({ publishAt: new Date('2027-01-03T16:00:00Z') }).publishAt).toBe(
      '2027-01-03T11:00',
    );
    expect(form.opening({ publishAt: '2027-01-03T16:00:00.000Z' }).publishAt).toBe(
      '2027-01-03T11:00',
    );
  });

  it('sends back the instant it opened on, to the millisecond', () => {
    for (const instant of [
      '2027-01-03T16:00:00.000Z',
      '2027-07-03T16:00:12.000Z',
      '2027-07-03T16:00:00.250Z',
    ]) {
      expect(form.payload(form.opening({ publishAt: new Date(instant) }))).toMatchObject({
        publishAt: instant,
      });
    }
  });

  it('says a refusal once: under its field, or beside the form when no field is about it', () => {
    const under = new ValidationFailedError('title: too long', {
      details: { errors: [{ path: ['title'], message: 'too long' }] },
    });
    const elsewhere = new ValidationFailedError('slug: taken', {
      details: { errors: [{ path: ['slug'], message: 'taken' }] },
    });
    const conflict = new ConflictError('already published');

    expect(form.errorBeside(under)).toBeNull();
    expect(form.errorBeside(elsewhere)).toBe(elsewhere);
    expect(form.errorBeside(conflict)).toBe(conflict);
  });
});

describe('Submission', () => {
  it('sends once however often it is asked while the first is on its way', async () => {
    const submission = new Submission();
    const send = vi.fn(async () => 'created');

    expect(await Promise.all([submission.run(send), submission.run(send)])).toEqual([
      'created',
      null,
    ]);
    expect(await submission.run(send)).toBe('created');
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe('Choices', () => {
  const authors = Array.from({ length: 30 }, (_, index) => ({
    id: `a${index}`,
    name: `Author ${index}`,
  }));
  const asked: Record<string, any>[] = [];
  const fetcher = async (_url: string, { body }: any) => {
    const { query } = body.params;
    if (body.method === 'author.list') asked.push(query);
    const rows = query?.where?.id
      ? authors.filter(({ id }) => id === query.where.id)
      : authors.slice(0, query?.limit);

    return {
      jsonrpc: '2.0',
      id: body.id,
      result: body.method === 'author.list' ? rows : null,
    };
  };
  const choicesOf = () => new Choices(fetcher as never, new EntityForm(Article).fields);

  it('offers the row a field already holds, however far it is in the list', async () => {
    const offer = await choicesOf().search('authorId', '', 'a27');

    expect(offer!.choices[0]).toEqual({ value: 'a27', label: 'Author 27' });
    expect(offer!.choices).toHaveLength(21);
  });

  it('asks nothing more when the row is among the first', async () => {
    asked.splice(0);
    await choicesOf().search('authorId', '', 'a3');

    expect(asked).toHaveLength(1);
  });

  it('names by its key a row the app does not show', async () => {
    expect((await choicesOf().search('authorId', '', 'gone'))!.choices[0]).toEqual({
      value: 'gone',
      label: 'gone',
    });
  });
});
