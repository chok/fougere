import { bool, entity } from '@fougere/schema';

export default class Verdict extends entity({ ok: bool() }) {}
