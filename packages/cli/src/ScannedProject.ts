import type { FougereConfig, Fronds, ScanResult } from '@fougere/core';

/** A project read without being started. */
export interface ScannedProject extends ScanResult {
  config: FougereConfig;
  /** Its fronds as they are written, where `fronds` holds each with what it extends. */
  written: Fronds;
}
