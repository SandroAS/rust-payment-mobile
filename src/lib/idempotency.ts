import * as Crypto from 'expo-crypto';

/**
 * Fresh Idempotency-Key for money-moving calls (refund approval). Screens
 * generate it once per user intent and reuse it on retries so a flaky network
 * can never trigger a double refund.
 */
export function newIdempotencyKey(): string {
  return Crypto.randomUUID();
}
