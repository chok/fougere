/** How a signature names a type: what a message quotes, and whether it may be absent. What fills it is the binding's. */
export interface TypeRef {
  /**
   * The type as it is written.
   * Ex: `Create<Post>`.
   */
  raw: string;
  /** What it is about: `Post` for `Create<Post>`, `string` for `Post['title']`. */
  name: string;
  array?: boolean;
  nullable?: boolean;
  undefined?: boolean;
  /** What a request sends, `Create<Post>`, so no collector of `Post` fills it. */
  sent?: true;
}
