import { Repository } from '@fougere/core';
import { entity, primary, text } from '@fougere/schema';

export class Preference extends entity({
  id: primary(),
  currency: text({ min: 3, max: 3 }),
}) {}

/** The user's preferences. It depends on no one, and nothing on the server depends on it. */
export default class PreferenceHandler extends Repository<Preference> {
  async current(): Promise<{ currency: string }> {
    const [row] = await this.list();

    return { currency: row?.currency ?? 'EUR' };
  }

  async choose(currency: string): Promise<{ currency: string }> {
    const [row] = await this.list();
    if (row) await this.update(row.id, { currency });
    else await this.create({ currency });

    return { currency };
  }
}
