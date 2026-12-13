import type { Fact } from '@fougere/core';
import CanLend from '../entities/CanLend.js';
import Verdict from '../entities/Verdict.js';

export default class JudgeHandler {
  async judge(question: Fact<CanLend>): Promise<Verdict> { void question; return { ok: true }; }
}
