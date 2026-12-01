import { z } from 'zod';

import { parseBRLToCents } from '@/lib/money';

/**
 * Merchant-initiated refund request. Amount is optional: empty means
 * "full remaining amount" (backend default). Rules from the contract:
 * amount > 0 and ≤ sale.amount_cents − sale.refunded_cents.
 */
export function makeRefundRequestSchema(remainingCents: number) {
  return z.object({
    amount: z
      .string()
      .trim()
      .refine((v) => v === '' || parseBRLToCents(v) !== null, 'Enter a valid amount, e.g. 50,00')
      .refine((v) => v === '' || (parseBRLToCents(v) ?? 0) > 0, 'Amount must be greater than zero')
      .refine(
        (v) => v === '' || (parseBRLToCents(v) ?? 0) <= remainingCents,
        'Amount exceeds what is left to refund',
      ),
    reason: z.string().trim().min(3, 'Reason is required (min. 3 characters)'),
  });
}

export type RefundRequestFormValues = z.infer<ReturnType<typeof makeRefundRequestSchema>>;
