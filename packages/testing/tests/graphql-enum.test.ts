import { afterAll, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import '@fougere/adapter-graphql';
import { answered } from './web.js';
import { testApp } from '../src/index.js';

const app = await testApp({ root: join(import.meta.dirname, 'fixtures'), fronds: ['press', 'shop'] });
afterAll(() => app.dispose());

const statusTypeOf = async (name: string) => {
  const query = `{ __type(name: "${name}") { fields { name type { name ofType { name } } } inputFields { name type { name ofType { name } } } } }`;
  const { data } = (await answered(app, 'POST', '/graphql', { body: { query } }))!.body as any;
  const field = [...(data.__type.fields ?? []), ...(data.__type.inputFields ?? [])].find((one: any) => one.name === 'status');

  return field.type.name ?? field.type.ofType.name;
};

describe('the enum of a status field', () => {
  it('is the same type in the input that writes it and the type that reads it', async () => {
    expect(await statusTypeOf('CreatePressArticleInput')).toBe(await statusTypeOf('PressArticle'));
  });

  it.each(['Create', 'Update'])('uses the product enum for %s through the catalog handler', async (operation) => {
    expect(await statusTypeOf('ShopProduct')).toBe('ShopProductStatusEnum');
    expect(await statusTypeOf(`${operation}ShopCatalogInput`)).toBe('ShopProductStatusEnum');
  });

  it('uses the article enum from the frond that declares the review input', async () => {
    expect(await statusTypeOf('ReviewShopCatalogInput')).toBe('PressArticleStatusEnum');
  });

  it('names an anonymous input enum after the operation and its handler', async () => {
    expect(await statusTypeOf('PreviewShopCatalogInput')).toBe('PreviewShopCatalogStatusEnum');
  });

  it('leaves an operation named after the field its own answer type', async () => {
    expect(await statusTypeOf('ShopProduct')).toBe('ShopProductStatusEnum');
    const query = '{ __type(name: "ShopProductStatus") { kind fields { name } } }';
    const { data } = (await answered(app, 'POST', '/graphql', { body: { query } }))!.body as any;

    expect(data.__type).toEqual({ kind: 'OBJECT', fields: [{ name: 'id' }, { name: 'label' }] });
  });
});

