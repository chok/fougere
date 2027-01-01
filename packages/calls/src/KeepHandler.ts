import { runningCall, type Event, type LogLine } from '@fougere/core';
import type { Recording } from './Recording.js';

/** Every line this process writes, kept with the call it was written inside. */
export default class KeepHandler {
  constructor(private readonly recording: Recording) {}

  /** Keep one line. */
  async record(line: Event<LogLine>): Promise<void> {
    this.recording.line(
      { ...line, args: line.args ?? [], at: line.at.getTime() },
      runningCall.current(),
    );
  }
}
