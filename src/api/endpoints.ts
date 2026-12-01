import type { ApiClient } from './client';
import type {
  ApproveRefundResponse,
  AuthResponse,
  CreateProductInput,
  CreateRefundRequestInput,
  LoginInput,
  PageParams,
  Paginated,
  PaymentIntent,
  PaymentIntentStatus,
  Product,
  ProductListParams,
  ReconciliationRun,
  Refund,
  RefundRequest,
  RefundRequestStatus,
  RefundStatus,
  RegisterInput,
  Sale,
  SaleStatus,
  StatusListParams,
  UpdateProductInput,
  User,
} from './types';

const id = (value: string) => encodeURIComponent(value);

/**
 * Typed endpoint functions — one per route in API_CONTRACT.md.
 * Only the authenticated back-office routes (+ auth) are used by this app.
 */
export function createApi(client: ApiClient) {
  const request: ApiClient['request'] = client.request.bind(client);

  return {
    auth: {
      register: (input: RegisterInput) =>
        request<AuthResponse>('POST', '/auth/register', { body: input, auth: false }),
      login: (input: LoginInput) =>
        request<AuthResponse>('POST', '/auth/login', { body: input, auth: false }),
      me: () => request<User>('GET', '/auth/me'),
    },

    products: {
      list: (params: ProductListParams = {}) =>
        request<Paginated<Product>>('GET', '/products', { query: { ...params } }),
      get: (productId: string) => request<Product>('GET', `/products/${id(productId)}`),
      create: (input: CreateProductInput) =>
        request<Product>('POST', '/products', { body: input }),
      update: (productId: string, input: UpdateProductInput) =>
        request<Product>('PATCH', `/products/${id(productId)}`, { body: input }),
      /** Soft delete (archive). */
      archive: (productId: string) => request<void>('DELETE', `/products/${id(productId)}`),
    },

    paymentIntents: {
      list: (params: StatusListParams<PaymentIntentStatus> = {}) =>
        request<Paginated<PaymentIntent>>('GET', '/payment-intents', { query: { ...params } }),
      get: (intentId: string) => request<PaymentIntent>('GET', `/payment-intents/${id(intentId)}`),
      updateMetadata: (intentId: string, metadata: Record<string, string>) =>
        request<PaymentIntent>('PATCH', `/payment-intents/${id(intentId)}`, { body: { metadata } }),
      cancel: (intentId: string) =>
        request<PaymentIntent>('POST', `/payment-intents/${id(intentId)}/cancel`),
    },

    sales: {
      list: (params: StatusListParams<SaleStatus> = {}) =>
        request<Paginated<Sale>>('GET', '/sales', { query: { ...params } }),
      get: (saleId: string) => request<Sale>('GET', `/sales/${id(saleId)}`),
      updateNotes: (saleId: string, notes: string | null) =>
        request<Sale>('PATCH', `/sales/${id(saleId)}`, { body: { notes } }),
    },

    refundRequests: {
      list: (params: StatusListParams<RefundRequestStatus> = {}) =>
        request<Paginated<RefundRequest>>('GET', '/refund-requests', { query: { ...params } }),
      get: (requestId: string) =>
        request<RefundRequest>('GET', `/refund-requests/${id(requestId)}`),
      create: (input: CreateRefundRequestInput) =>
        request<RefundRequest>('POST', '/refund-requests', { body: input }),
      approve: (requestId: string, idempotencyKey?: string) =>
        request<ApproveRefundResponse>('POST', `/refund-requests/${id(requestId)}/approve`, {
          headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
        }),
      reject: (requestId: string, reason: string) =>
        request<RefundRequest>('POST', `/refund-requests/${id(requestId)}/reject`, {
          body: { reason },
        }),
    },

    refunds: {
      list: (params: StatusListParams<RefundStatus> = {}) =>
        request<Paginated<Refund>>('GET', '/refunds', { query: { ...params } }),
      get: (refundId: string) => request<Refund>('GET', `/refunds/${id(refundId)}`),
    },

    reconciliation: {
      listRuns: (params: PageParams = {}) =>
        request<Paginated<ReconciliationRun>>('GET', '/reconciliation/runs', {
          query: { ...params },
        }),
      getRun: (runId: string) =>
        request<ReconciliationRun>('GET', `/reconciliation/runs/${id(runId)}`),
      runNow: () => request<ReconciliationRun>('POST', '/reconciliation/runs'),
    },
  };
}

export type Api = ReturnType<typeof createApi>;
