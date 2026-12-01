import { useQuery } from '@tanstack/react-query';

import { api } from '@/api';
import { queryKeys } from '@/lib/queryClient';

/**
 * The contract has no stats endpoint, so KPIs are derived from list
 * endpoints: `total` of a 1-item page gives counts cheaply, and revenue is
 * summed over the most recent page of sales (max per_page = 100).
 */
export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: async () => {
      const [activeProducts, sales, recentSales, pendingRefunds, intents, succeededIntents, runs] =
        await Promise.all([
          api.products.list({ active: true, per_page: 1 }),
          api.sales.list({ per_page: 1 }),
          api.sales.list({ per_page: 100 }),
          api.refundRequests.list({ status: 'pending', per_page: 1 }),
          api.paymentIntents.list({ per_page: 1 }),
          api.paymentIntents.list({ status: 'succeeded', per_page: 1 }),
          api.reconciliation.listRuns({ per_page: 1 }),
        ]);

      const grossCents = recentSales.data.reduce((sum, s) => sum + s.amount_cents, 0);
      const refundedCents = recentSales.data.reduce((sum, s) => sum + s.refunded_cents, 0);

      return {
        activeProducts: activeProducts.total,
        salesCount: sales.total,
        revenueSampleSize: recentSales.data.length,
        grossCents,
        refundedCents,
        netCents: grossCents - refundedCents,
        pendingRefundRequests: pendingRefunds.total,
        intentsCount: intents.total,
        conversionRate: intents.total > 0 ? succeededIntents.total / intents.total : null,
        lastRun: runs.data[0] ?? null,
      };
    },
  });
}
