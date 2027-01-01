export interface FougereErrorOptions {
  cause?: unknown;
  details?: Record<string, unknown>;
  address?: string;
  operation?: string;
  trackingId?: string;
}
