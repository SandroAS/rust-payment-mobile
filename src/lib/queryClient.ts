import { QueryClient } from '@tanstack/react-query';

import { isApiError } from '@/api/client';

export const PAGE_SIZE = 20;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: (failureCount, error) => {
          // Never retry client errors (4xx); a 401 already logged the user out.
          if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
          return failureCount < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}

/** Next page for TanStack `useInfiniteQuery` over the contract's pagination envelope. */
export function nextPageParam(last: { page: number; per_page: number; total: number }) {
  return last.page * last.per_page < last.total ? last.page + 1 : undefined;
}

/** Query keys in one place so mutations can invalidate precisely. */
export const queryKeys = {
  me: ['me'] as const,
  products: ['products'] as const,
  product: (id: string) => ['products', id] as const,
  sales: ['sales'] as const,
  sale: (id: string) => ['sales', id] as const,
  paymentIntents: ['payment-intents'] as const,
  paymentIntent: (id: string) => ['payment-intents', id] as const,
  refundRequests: ['refund-requests'] as const,
  refundRequest: (id: string) => ['refund-requests', id] as const,
  refunds: ['refunds'] as const,
  refund: (id: string) => ['refunds', id] as const,
  reconciliationRuns: ['reconciliation-runs'] as const,
  reconciliationRun: (id: string) => ['reconciliation-runs', id] as const,
  dashboard: ['dashboard'] as const,
};
