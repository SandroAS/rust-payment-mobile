import { screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { Text } from 'react-native';

import { api } from '@/api';
import { jsonResponse, renderWithProviders, user } from '@/test/utils';

import { useAuth } from '../AuthProvider';

function Probe() {
  const { status, sessionExpired } = useAuth();
  return <Text>{`${status}${sessionExpired ? ':expired' : ''}`}</Text>;
}

describe('AuthProvider', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('restores the session from secure storage', async () => {
    await SecureStore.setItemAsync('rust-payment.jwt', 'stored-jwt');
    await SecureStore.setItemAsync('rust-payment.user', JSON.stringify(user));

    await renderWithProviders(<Probe />, { withAuth: true });

    expect(await screen.findByText('signed-in')).toBeOnTheScreen();
  });

  it('signs out and wipes the token when the API answers 401', async () => {
    await SecureStore.setItemAsync('rust-payment.jwt', 'expired-jwt');
    global.fetch = jest.fn(async () =>
      jsonResponse(401, { error: { code: 'unauthorized', message: 'token expired' } }),
    ) as unknown as typeof fetch;

    await renderWithProviders(<Probe />, { withAuth: true });
    await screen.findByText('signed-in');

    await expect(api.auth.me()).rejects.toMatchObject({ status: 401 });

    expect(await screen.findByText('signed-out:expired')).toBeOnTheScreen();
    await waitFor(() => expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('rust-payment.jwt'));
    expect(await SecureStore.getItemAsync('rust-payment.jwt')).toBeNull();
  });
});
