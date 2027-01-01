import type { ResponseResult, Rest, RestRequest } from '@fougere/adapter-rest';

export default class Powered implements Partial<Rest> {
  constructor(private inner: Rest) {}

  answer(request: RestRequest): Promise<ResponseResult> {
    return this.inner.answer(request);
  }
}
