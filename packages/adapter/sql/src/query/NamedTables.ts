import {
  AliasNode,
  FromNode,
  IdentifierNode,
  OperationNodeTransformer,
  TableNode,
  type JoinNode,
  type KyselyPlugin,
  type OperationNode,
  type QueryId,
  type SelectQueryNode,
} from 'kysely';

/** Reads each name a query was given as the columns of the entity behind it. */
export class NamedTables extends OperationNodeTransformer {
  constructor(private readonly tables: ReadonlyMap<string, SelectQueryNode>) {
    super();
  }

  static plugin(tables: ReadonlyMap<string, SelectQueryNode>): KyselyPlugin {
    const transformer = new NamedTables(tables);

    return {
      transformQuery: ({ node, queryId }) => transformer.transformNode(node, queryId),
      transformResult: async ({ result }) => result,
    };
  }

  protected override transformFrom(node: FromNode, queryId?: QueryId): FromNode {
    const { froms } = super.transformFrom(node, queryId);

    return FromNode.create(froms.map((one) => this.named(one)));
  }

  protected override transformJoin(node: JoinNode, queryId?: QueryId): JoinNode {
    const join = super.transformJoin(node, queryId);

    return { ...join, table: this.named(join.table) };
  }

  private named(node: OperationNode): OperationNode {
    if (TableNode.is(node)) {
      const name = node.table.identifier.name;
      const rows = this.tables.get(name);

      return rows ? AliasNode.create(rows, IdentifierNode.create(name)) : node;
    }
    if (!AliasNode.is(node) || !TableNode.is(node.node)) return node;
    const rows = this.tables.get(node.node.table.identifier.name);

    return rows ? AliasNode.create(rows, node.alias) : node;
  }
}
