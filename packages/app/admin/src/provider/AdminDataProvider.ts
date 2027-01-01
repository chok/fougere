import { AppClient, EntityForm, ResultPage, type CallInput } from '@fougere/app/client';
import { FougereError, validationErrorsOf } from '@fougere/core/contract';
import type { DataProvider, GetListParams, Identifier, RaRecord } from 'react-admin';
import type { AdminModel } from '../resource/AdminModel.js';
import type { AdminResource } from '../resource/AdminResource.js';

type Values = Record<string, unknown>;

/** What React Admin asks, as calls of the app: it wants every key called `id`, and an entity calls its own what it wants. */
export class AdminDataProvider {
  constructor(
    private readonly client: AppClient,
    private readonly model: AdminModel,
  ) {}

  /** The nine functions React Admin calls by name, whatever it holds them in. */
  functions(): DataProvider {
    return {
      getList: async (name, params) => this.list(this.model.find(name), params) as never,
      getOne: async (name, { id }) =>
        ({ data: await this.one(this.model.find(name), id) }) as never,
      getMany: async (name, { ids }) =>
        ({ data: await this.many(this.model.find(name), ids) }) as never,
      getManyReference: async (name, { target, id, ...params }) =>
        this.list(this.model.find(name), {
          ...params,
          filter: { ...params.filter, [target]: id },
        }) as never,
      create: async (name, { data }) => {
        const resource = this.model.find(name);
        const input = resource.createForm!.payload(this.renamed(data, resource));

        return {
          data: this.identified(await this.call(resource, 'create', { input }), resource),
        } as never;
      },
      update: async (name, { id, data, previousData }) => {
        const resource = this.model.find(name);
        const input = resource.updateForm!.payload(
          this.renamed(this.changed(data, previousData), resource),
          { isEdited: true },
        );

        return {
          data: this.identified(
            await this.call(resource, 'update', { params: { id: String(id) }, input }),
            resource,
          ),
        } as never;
      },
      delete: async (name, { id, previousData }) => {
        await this.call(this.model.find(name), 'delete', { params: { id: String(id) } });

        return { data: previousData ?? { id } } as never;
      },
      updateMany: async (name, { ids, data }) => {
        const resource = this.model.find(name);
        await Promise.all(
          ids.map((id) =>
            this.call(resource, 'update', {
              params: { id: String(id) },
              input: this.renamed(data, resource),
            }),
          ),
        );

        return { data: ids };
      },
      deleteMany: async (name, { ids }) => {
        const outcomes = await Promise.allSettled(
          ids.map((id) =>
            this.call(this.model.find(name), 'delete', { params: { id: String(id) } }),
          ),
        );
        const refusals = outcomes
          .filter((outcome) => outcome.status === 'rejected')
          .map(({ reason }) => reason as Error & { code?: string });
        if (refusals.length > 0) {
          throw Object.assign(
            new Error(
              `${ids.length - refusals.length} deleted, ${refusals.length} refused. ${refusals[0]!.message}`,
            ),
            { code: refusals[0]!.code },
          );
        }

        return { data: ids };
      },
    };
  }

  private async list(
    resource: AdminResource,
    { pagination, sort, filter = {} }: Partial<GetListParams>,
  ) {
    const { page = 1, perPage = 25 } = pagination ?? {};
    const offset = (page - 1) * perPage;
    if (!resource.isPaged) return this.pageOfAll(resource, offset, perPage, sort);

    const where = this.renamed(filter as Values, resource);
    const { items, total, hasMore } = new ResultPage<Values>(
      await this.call(resource, 'list', {
        query: {
          limit: perPage,
          offset,
          count: true,
          ...(sort?.field
            ? {
                orderBy: this.nameOf(sort.field, resource),
                order: sort.order.toLowerCase(),
              }
            : {}),
          ...(Object.keys(where).length > 0 ? { where } : {}),
        },
      }),
    );

    return {
      data: items.map((row) => this.identified(row, resource)),
      ...(total === undefined ? {} : { total }),
      pageInfo: {
        hasNextPage:
          total === undefined ? hasMore === true : offset + items.length < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  /** A list that takes no option answers every row, which is ordered and cut here. */
  private async pageOfAll(
    resource: AdminResource,
    offset: number,
    limit: number,
    sort: GetListParams['sort'],
  ) {
    const { items } = new ResultPage<Values>(await this.call(resource, 'list', {}));
    const rows = items.map((row) => this.identified(row, resource));
    if (sort?.field) {
      const direction = sort.order === 'DESC' ? -1 : 1;
      const text = (row: RaRecord): string =>
        row[sort.field] instanceof Date
          ? (row[sort.field] as Date).toISOString()
          : String(row[sort.field] ?? '');
      rows.sort(
        (one, other) =>
          direction * text(one).localeCompare(text(other), undefined, { numeric: true }),
      );
    }

    return { data: rows.slice(offset, offset + limit), total: rows.length };
  }

  private async one(resource: AdminResource, id: Identifier): Promise<RaRecord> {
    const row = await this.call(resource, 'findById', { params: { id: String(id) } });
    if (!row)
      throw Object.assign(new Error(`${resource.label} ${id} not found`), {
        status: 404,
      });

    return this.identified(row, resource);
  }

  /** The rows the caller may read: one refused leaves the others. */
  private async many(
    resource: AdminResource,
    ids: readonly Identifier[],
  ): Promise<RaRecord[]> {
    const answers = await Promise.allSettled(
      ids.map((id) => this.call(resource, 'findById', { params: { id: String(id) } })),
    );

    return answers.flatMap((answer) =>
      answer.status === 'fulfilled' && answer.value
        ? [this.identified(answer.value, resource)]
        : [],
    );
  }

  private async call(
    { name }: AdminResource,
    op: string,
    input: CallInput,
  ): Promise<unknown> {
    try {
      return await this.client.send({ address: name, op }, input);
    } catch (failure) {
      const refusals = validationErrorsOf(failure);
      if (!refusals) throw failure;
      throw Object.assign(new Error(FougereError.from(failure).message), {
        status: 400,
        body: { errors: EntityForm.errorsByField(refusals) },
      });
    }
  }

  private identified(row: unknown, { primary }: AdminResource): RaRecord {
    const values = row as Values;

    return { ...values, id: values[primary] as Identifier };
  }

  private renamed(values: Values, resource: AdminResource): Values {
    return Object.fromEntries(
      Object.entries(values).map(([field, value]) => [
        this.nameOf(field, resource),
        value,
      ]),
    );
  }

  private nameOf(field: string, { primary }: AdminResource): string {
    return field === 'id' ? primary : field;
  }

  private changed(data: Values, before?: Values): Values {
    return before
      ? Object.fromEntries(
          Object.entries(data).filter(
            ([field, value]) => JSON.stringify(value) !== JSON.stringify(before[field]),
          ),
        )
      : data;
  }
}
