import { entity, number, primary } from '@fougere/schema';

export default class Fine extends entity({ id: primary(), amount: number() }) {}
