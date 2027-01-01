import type { ResponseResult } from '@fougere/http';
import type { AppLike } from '../route/AppLike.js';
import { OperationAddress } from '../route/OperationAddress.js';
import { DocsPage } from './DocsPage.js';
import { OpenApi } from './OpenApi.js';

type DocsReader = 'swagger' | 'scalar';

/** What REST publishes of itself, and only when `protocols:` says so: `{prefix}/openapi.json`, `{prefix}/docs`. */
export class PublishedApi {
  constructor(private readonly app: AppLike) {}

  /** What it answers at this path, or nothing for any other request. */
  at(method: string, path: string): ResponseResult | undefined {
    if (method !== 'GET' || !this.paths.includes(path)) return undefined;
    if (path === this.documentPath)
      return { status: 200, data: new OpenApi(this.app).document };

    return {
      status: 200,
      data: new DocsPage(this.documentPath)[this.reader!](),
      raw: true,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    };
  }

  /** Every path it answers, for a router that mounts each one. */
  get paths(): string[] {
    if (!this.options) return [];

    return [this.documentPath, ...(this.reader ? [`${this.prefix}/docs`] : [])];
  }

  private get options() {
    return this.app.protocols?.rest?.openapi;
  }

  private get reader(): DocsReader | undefined {
    const ui = this.options?.ui;

    return ui === true ? 'swagger' : ui || undefined;
  }

  private get prefix(): string {
    return OperationAddress.prefixOf(this.app.protocols);
  }

  private get documentPath(): string {
    return `${this.prefix}/openapi.json`;
  }
}
