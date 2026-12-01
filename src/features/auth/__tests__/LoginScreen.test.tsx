import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';

import { api } from '@/api';
import { ApiError } from '@/api/client';
import { renderWithProviders, user } from '@/test/utils';

import { LoginScreen } from '../LoginScreen';

describe('<LoginScreen />', () => {
  afterEach(() => jest.restoreAllMocks());

  async function fill(email: string, password: string) {
    await fireEvent.changeText(screen.getByLabelText('Email'), email);
    await fireEvent.changeText(screen.getByLabelText('Password'), password);
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  }

  it('validates the form before calling the API', async () => {
    const login = jest.spyOn(api.auth, 'login');
    await renderWithProviders(<LoginScreen />, { withAuth: true });
    await screen.findByRole('button', { name: 'Sign in' });

    await fill('not-an-email', '');

    expect(await screen.findByText('Enter a valid email')).toBeOnTheScreen();
    expect(screen.getByText('Password is required')).toBeOnTheScreen();
    expect(login).not.toHaveBeenCalled();
  });

  it('logs in and stores the JWT in secure storage', async () => {
    const login = jest.spyOn(api.auth, 'login').mockResolvedValue({ token: 'jwt-abc', user });
    await renderWithProviders(<LoginScreen />, { withAuth: true });
    await screen.findByRole('button', { name: 'Sign in' });

    await fill(' ana@shop.com ', 'secret123');

    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: 'ana@shop.com', password: 'secret123' }));
    await waitFor(() => expect(SecureStore.setItemAsync).toHaveBeenCalledWith('rust-payment.jwt', 'jwt-abc'));
  });

  it('shows a friendly message on wrong credentials (401)', async () => {
    jest
      .spyOn(api.auth, 'login')
      .mockRejectedValue(new ApiError(401, 'unauthorized', 'invalid credentials'));
    await renderWithProviders(<LoginScreen />, { withAuth: true });
    await screen.findByRole('button', { name: 'Sign in' });

    await fill('ana@shop.com', 'wrong-pass');

    expect(await screen.findByText('Invalid email or password')).toBeOnTheScreen();
  });

  it('shows API/network errors as-is', async () => {
    jest
      .spyOn(api.auth, 'login')
      .mockRejectedValue(new ApiError(0, 'network_error', 'Could not reach the API (Network request failed)'));
    await renderWithProviders(<LoginScreen />, { withAuth: true });
    await screen.findByRole('button', { name: 'Sign in' });

    await fill('ana@shop.com', 'secret123');

    expect(await screen.findByText('Could not reach the API (Network request failed)')).toBeOnTheScreen();
  });
});
