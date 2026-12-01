import { session } from '@/auth/session';
import { API_URL } from '@/config/env';

import { createApiClient } from './client';
import { createApi } from './endpoints';

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

/** Subscribe to 401s from authenticated calls (AuthProvider logs the user out). */
export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export const apiClient = createApiClient({
  baseUrl: API_URL,
  getToken: session.getToken,
  onUnauthorized: () => unauthorizedListeners.forEach((l) => l()),
});

export const api = createApi(apiClient);

export * from './client';
export * from './types';
export { createApi, type Api } from './endpoints';
