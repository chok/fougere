import type { Event } from '@fougere/core';
import CanLend from '../entities/CanLend.js';
import Verdict from '../entities/Verdict.js';

export default class JudgeHandler {
  async judge(question: Event<CanLend>): Promise<Verdict> {
    void question;

    return { ok: true };
  }
}
