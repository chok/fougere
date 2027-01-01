import {
  Rest,
  type ResponseResult,
  type RestRequest,
  type RestResponse,
} from '@fougere/adapter-rest';
import type FormHandler from '../handlers/FormHandler.js';

type Moved = RestResponse<301, { location: string }>;

export default class FormRest extends Rest<FormHandler> {
  constructor(inner: Rest<FormHandler>) {
    super(inner);
  }

  async designated(
    request: RestRequest,
  ): Promise<ResponseResult | Moved | RestResponse<410>> {
    return this.inner!.answer(request);
  }
}
