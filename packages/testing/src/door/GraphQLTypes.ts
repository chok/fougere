/** The little of a GraphQL schema a document is written from. */
export interface GraphQLSchema {
  getQueryType(): GraphQLRoot | null | undefined;
  getMutationType(): GraphQLRoot | null | undefined;
}

interface GraphQLRoot {
  getFields(): Record<string, GraphQLField>;
}

export interface GraphQLField {
  name: string;
  type: GraphQLType;
  args: readonly { name: string; type: GraphQLType }[];
}

export interface GraphQLType {
  /** What a list, or a type that is never `null`, wraps. */
  ofType?: GraphQLType;
  getFields?(): Record<string, GraphQLField>;
  getValues?(): readonly { name: string; value: unknown }[];
}
