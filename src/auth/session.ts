import * as SecureStore from 'expo-secure-store';

import type { User } from '@/api/types';

const TOKEN_KEY = 'rust-payment.jwt';
const USER_KEY = 'rust-payment.user';

/**
 * In-memory mirror of the JWT so the API client can read it synchronously.
 * The persistent copy lives in the platform keychain/keystore via
 * expo-secure-store (never AsyncStorage).
 */
let currentToken: string | null = null;

export const session = {
  getToken: (): string | null => currentToken,

  async load(): Promise<{ token: string | null; user: User | null }> {
    const [token, rawUser] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(USER_KEY),
    ]);
    currentToken = token;
    let user: User | null = null;
    if (rawUser) {
      try {
        user = JSON.parse(rawUser) as User;
      } catch {
        user = null;
      }
    }
    return { token, user };
  },

  async save(token: string, user: User): Promise<void> {
    currentToken = token;
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, token),
      SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
    ]);
  },

  async clear(): Promise<void> {
    currentToken = null;
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]);
  },
};
