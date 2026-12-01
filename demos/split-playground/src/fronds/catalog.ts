/** What is on the shelf. It depends on no one. */
export default class ProductHandler {
  async list(): Promise<{ sku: string; name: string }[]> {
    return [
      { sku: 'fern-01', name: 'Fern' },
      { sku: 'moss-02', name: 'Moss' },
      { sku: 'lichen-03', name: 'Lichen' },
    ];
  }
}
