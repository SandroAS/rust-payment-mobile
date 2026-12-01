/**
 * Types mirroring the shared rust-payment API contract (v1).
 * Keep this file in sync with API_CONTRACT.md — it is the single source of
 * truth for the mobile app. Money is always integer cents.
 */

export type Uuid = string;
/** RFC 3339 UTC timestamp. */
export type Timestamp = string;
export type Currency = 'BRL';

// ---------- Conventions ----------

export interface Paginated<T> {
  data: T[];
  page: number;
  per_page: number;
  total: number;
}

export interface PageParams {
  page?: number;
  /** Max 100 (enforced by the backend). */
  per_page?: number;
}

export type ApiErrorCode =
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'invalid_state'
  | 'gateway_error'
  | 'internal_error';

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string };
}

// ---------- Resources ----------

export interface User {
  id: Uuid;
  name: string;
  email: string;
  created_at: Timestamp;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Product {
  id: Uuid;
  name: string;
  description: string | null;
  price_cents: number;
  currency: Currency;
  active: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type PaymentMethod = 'credit_card' | 'pix';

export interface Customer {
  name: string;
  email: string;
  document: string;
  phone: string | null;
}

export type PaymentIntentStatus =
  | 'requires_confirmation'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'canceled';

export interface PixData {
  qr_code: string;
  qr_code_url: string;
  expires_at: Timestamp;
}

export interface PaymentIntent {
  id: Uuid;
  product_id: Uuid;
  quantity: number;
  amount_cents: number;
  currency: Currency;
  payment_method: PaymentMethod;
  installments: number;
  status: PaymentIntentStatus;
  customer: Customer;
  /** Only returned on creation and on public reads. */
  client_secret?: string;
  gateway_order_id: string | null;
  gateway_charge_id: string | null;
  failure_reason: string | null;
  pix: PixData | null;
  sale_id: Uuid | null;
  metadata: Record<string, string>;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type SaleStatus = 'paid' | 'partially_refunded' | 'refunded';

export interface Sale {
  id: Uuid;
  payment_intent_id: Uuid;
  product_id: Uuid;
  product_name: string;
  quantity: number;
  amount_cents: number;
  refunded_cents: number;
  currency: Currency;
  payment_method: PaymentMethod;
  status: SaleStatus;
  customer: Customer;
  gateway_charge_id: string;
  notes: string | null;
  paid_at: Timestamp;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type RefundRequestStatus = 'pending' | 'approved' | 'rejected';

export interface RefundRequest {
  id: Uuid;
  sale_id: Uuid;
  amount_cents: number;
  reason: string;
  requested_by: 'customer' | 'merchant';
  status: RefundRequestStatus;
  rejection_reason: string | null;
  refund_id: Uuid | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type RefundStatus = 'pending' | 'succeeded' | 'failed';

export interface Refund {
  id: Uuid;
  sale_id: Uuid;
  refund_request_id: Uuid;
  amount_cents: number;
  status: RefundStatus;
  gateway_charge_id: string;
  failure_reason: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type ReconciliationRunStatus = 'running' | 'completed' | 'failed';

export interface ReconciliationItem {
  id: Uuid;
  sale_id: Uuid;
  gateway_charge_id: string;
  local_status: string;
  gateway_status: string;
  local_amount_cents: number;
  gateway_amount_cents: number;
  action: 'status_updated' | 'flagged' | 'none';
  details: string;
}

export interface ReconciliationRun {
  id: Uuid;
  trigger: 'cron' | 'manual';
  status: ReconciliationRunStatus;
  checked: number;
  matched: number;
  mismatched: number;
  fixed: number;
  started_at: Timestamp;
  finished_at: Timestamp | null;
  /** Only present in the detail endpoint. */
  items?: ReconciliationItem[];
}

// ---------- Request payloads ----------

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProductListParams extends PageParams {
  active?: boolean;
}

export interface CreateProductInput {
  name: string;
  description?: string | null;
  price_cents: number;
  currency?: Currency;
  active?: boolean;
}

export type UpdateProductInput = Partial<
  Pick<Product, 'name' | 'description' | 'price_cents' | 'active'>
>;

export interface StatusListParams<S extends string> extends PageParams {
  status?: S;
}

export interface CreateRefundRequestInput {
  sale_id: Uuid;
  /** Defaults to the full remaining amount on the backend. */
  amount_cents?: number;
  reason: string;
}

export interface ApproveRefundResponse {
  refund_request: RefundRequest;
  refund: Refund;
}
