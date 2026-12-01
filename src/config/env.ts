/**
 * Runtime configuration. `EXPO_PUBLIC_*` variables are inlined by Metro at
 * build time, so they must be read with static `process.env.X` access.
 *
 * Note for local development: `localhost` only works on the iOS simulator and
 * web. On the Android emulator use http://10.0.2.2:8080/api/v1 and on a
 * physical device use your machine's LAN IP (e.g. http://192.168.0.10:8080/api/v1).
 */
const trimSlash = (url: string) => url.replace(/\/+$/, '');

export const API_URL = trimSlash(
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api/v1',
);

export const CHECKOUT_URL = trimSlash(
  process.env.EXPO_PUBLIC_CHECKOUT_URL || 'http://localhost:3000',
);

export function checkoutLink(productId: string): string {
  return `${CHECKOUT_URL}/checkout/${productId}`;
}
