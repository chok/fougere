import { entity, primary, text } from '@fougere/schema';

export default class Chapter extends entity({ slug: primary(), title: text() }) {}
