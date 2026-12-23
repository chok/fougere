export type JsonObject = Record<string, unknown>;

/** OpenAPI 3.1 — the part of it this writes. */
export interface OpenApiDocument {
  openapi: '3.1.0';
  info: { title: string; version: string };
  tags: { name: string }[];
  paths: Record<string, Record<string, JsonObject>>;
  components: { schemas: Record<string, JsonObject> };
}
