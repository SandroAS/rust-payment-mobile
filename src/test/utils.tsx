import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';

import { AuthProvider } from '@/auth/AuthProvider';
import type { Product, RefundRequest, Sale, User } from '@/api/types';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
}

export async function renderWithProviders(ui: ReactElement, { withAuth = false } = {}) {
  const queryClient = makeQueryClient();
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {withAuth ? <AuthProvider>{children}</AuthProvider> : children}
    </QueryClientProvider>
  );
  const result = await render(ui, { wrapper: Wrapper });
  return { queryClient, ...result };
}

/** Minimal fetch Response stand-in. */
export function jsonResponse(status: number, body?: unknown): Response {
  const text = body === undefined ? '' : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => JSON.parse(text),
    text: async () => text,
  } as Response;
}

export const user: User = {
  id: 'u-1',
  name: 'Ana',
  email: 'ana@shop.com',
  created_at: '2026-01-01T00:00:00Z',
};

export const product: Product = {
  id: 'p-1',
  name: 'Course',
  description: null,
  price_cents: 19990,
  currency: 'BRL',
  active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

export const sale: Sale = {
  id: 's-1',
  payment_intent_id: 'pi-1',
  product_id: 'p-1',
  product_name: 'Course',
  quantity: 1,
  amount_cents: 19990,
  refunded_cents: 0,
  currency: 'BRL',
  payment_method: 'credit_card',
  status: 'paid',
  customer: { name: 'João', email: 'joao@mail.com', document: '12345678909', phone: null },
  gateway_charge_id: 'ch_1',
  notes: null,
  paid_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

export const refundRequest: RefundRequest = {
  id: 'rr-1',
  sale_id: 's-1',
  amount_cents: 19990,
  reason: 'Not as described',
  requested_by: 'customer',
  status: 'pending',
  rejection_reason: null,
  refund_id: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};
