# rust-payment-mobile

[![CI](https://github.com/SandroAS/rust-payment-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/SandroAS/rust-payment-mobile/actions/workflows/ci.yml)

Mobile back-office for **rust-payment**, a payments backend written in Rust. This is the React Native (Expo) counterpart of the web admin: a merchant signs in and manages products, sales, payment intents, refund requests, refunds and reconciliation runs from a phone.

| Repository | Role |
| --- | --- |
| [rust-payment](https://github.com/SandroAS/rust-payment) | Rust (Axum) backend that implements the shared API contract |
| [rust-payment-admin](https://github.com/SandroAS/rust-payment-admin) | React + Vite web back-office |
| **rust-payment-mobile** (this repo) | React Native + Expo back-office |
| [rust-payment-checkout](https://github.com/SandroAS/rust-payment-checkout) | Next.js public checkout |

All four repositories follow the same API contract (`/api/v1`, JWT auth, paginated lists, a single error envelope, money stored as integer cents).

## Features

- **Auth**: register and log in. The JWT is kept in the platform keychain/keystore. Logout is explicit, and any `401` from the API ends the session and returns to the login screen with a "session expired" notice.
- **Dashboard**: KPIs derived from the list endpoints (net revenue sample, sales, pending refund requests, active products, payment intents, intent conversion, last reconciliation run).
- **Products**: infinite list with pull-to-refresh and an active/inactive filter. Create and edit, with prices typed in BRL (`1.234,56`) and sent as cents. Archive (soft delete). Share or copy the public checkout link `${EXPO_PUBLIC_CHECKOUT_URL}/checkout/{id}`.
- **Sales**: list filtered by status, plus a detail screen where you can edit internal notes and open a merchant **refund request** for the full remaining amount or a partial amount.
- **Payment intents**: list and detail (customer, Pix data, metadata), and cancel while the intent is `requires_confirmation` or `processing`.
- **Refund requests**: the pending queue first. **Approve** sends a generated `Idempotency-Key`, and the same key is reused on retries. **Reject** requires a reason.
- **Refunds**: list and detail.
- **Reconciliation**: list of runs, run detail with its items (polls while the run is `running`), and **Run now**.

## Architecture decisions

| Decision | Why |
| --- | --- |
| **Expo (managed workflow, SDK 58)** | No native folders to maintain. `ios/` and `android/` are generated from `app.json` and config plugins (Continuous Native Generation). Every module used ships in Expo Go, so `npx expo start` is all you need to run it. |
| **Expo Router (file-based navigation)** | Routes in `src/app/` mirror the API's resources (`/sales/[id]`, `/refund-requests/[id]`…). `Stack.Protected` guards give a declarative auth gate: signed-out users can only reach `login`/`register`, and the navigator switches when the auth state changes. Deep links (`rustpayment://sales/<id>`) work with no extra setup. |
| **Secure token storage** | The JWT is stored with `expo-secure-store` (iOS Keychain / Android Keystore), never in AsyncStorage. A small in-memory mirror (`src/auth/session.ts`) lets the HTTP client read it synchronously. |
| **Typed API client that mirrors the contract** | `src/api/types.ts` matches the shared contract field for field, and `src/api/endpoints.ts` has one function per route. `createApiClient` is a thin `fetch` wrapper that adds the bearer token, builds query strings, turns the `{ error: { code, message } }` envelope into a typed `ApiError` (with fallbacks for non-JSON bodies and network failures) and emits a 401 signal that `AuthProvider` listens to. Because it takes `fetchImpl`, it is easy to test. |
| **TanStack Query** | Server state, caching, pull-to-refresh and `useInfiniteQuery` pagination over the contract's `{ data, page, per_page, total }` envelope (`usePaginatedQuery`). Query keys live in one place (`queryKeys`), so each mutation invalidates exactly the lists it affects. Client errors (4xx) are never retried. |
| **react-hook-form + zod** | Form schemas hold the business rules on the client: password min 8, price > 0, refund amount ≤ what is left to refund. Inputs stay as strings (what the user types) and are converted to cents in one tested function (`parseBRLToCents`), using integer math with no floating point. |
| **Money** | Always integer cents end to end, formatted with `Intl.NumberFormat('pt-BR', { currency: 'BRL' })` for display only. |
| **Idempotent refunds** | Approving a refund moves money. The `Idempotency-Key` (`expo-crypto` UUID) is generated once per refund request shown on screen and reused for every retry, so a timeout followed by a retry cannot refund twice. |
| **Testing** | `jest-expo` + React Native Testing Library 14, with mocks only (no backend needed): `fetch` and the API client are mocked, and so are `expo-secure-store`, `expo-crypto` and `expo-router`. |

### Project layout

```
src/
  app/                 Expo Router routes (screens)
    _layout.tsx        providers + auth guard (Stack.Protected)
    login.tsx, register.tsx
    (app)/(tabs)/      Dashboard, Products, Sales, Refund requests, More
    (app)/products/    new, [id] (edit / archive / share)
    (app)/sales/       [id] (notes, refund request)
    (app)/payment-intents/, refund-requests/, refunds/, reconciliation/
  api/                 contract types, fetch client, endpoint functions
  auth/                AuthProvider + secure session storage
  features/            screen-level building blocks + zod schemas
  components/          small UI kit (Button, TextField, PaginatedList…)
  hooks/               usePaginatedQuery
  lib/                 money, formatting, query client, idempotency
  config/env.ts        EXPO_PUBLIC_* configuration
```

## Running locally

Requirements: Node.js **22.13+**, and either the Expo Go app on a device or an iOS simulator / Android emulator. You also need the [rust-payment](https://github.com/SandroAS/rust-payment) backend running (`PAGARME_MODE=mock` lets the whole flow run without a Pagar.me account).

```bash
npm install
cp .env.example .env      # then adjust the URLs (see below)
npx expo start            # press i (iOS simulator), a (Android emulator) or scan the QR code with Expo Go
```

### Environment

| Variable | Default | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `http://localhost:8080/api/v1` | Base URL of the backend API (including `/api/v1`) |
| `EXPO_PUBLIC_CHECKOUT_URL` | `http://localhost:3000` | Public checkout base URL, used to build `…/checkout/{productId}` share links |

`localhost` points at a different machine depending on where the app runs:

- **iOS simulator / web**: `http://localhost:8080/api/v1` works as is.
- **Android emulator**: the host machine is `10.0.2.2`, so use `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api/v1`.
- **Physical device (Expo Go)**: use your computer's LAN IP, e.g. `http://192.168.0.10:8080/api/v1`. The phone must be on the same network, and the backend must listen on `0.0.0.0`.

`EXPO_PUBLIC_*` values are inlined at bundle time, so restart `npx expo start` (use `-c` to clear the cache) after you change them. The current values are shown in the app under **More → Environment**.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Expo dev server |
| `npm run typecheck` | `tsc --noEmit` (strict, `noUncheckedIndexedAccess`) |
| `npm run lint` | ESLint (`eslint-config-expo`, zero warnings allowed) |
| `npm test` | Jest unit and component tests |

CI (`.github/workflows/ci.yml`) runs install, typecheck, lint and test on every push and pull request.

## Screens

| Screen | Route | Highlights |
| --- | --- | --- |
| Login / Register | `/login`, `/register` | zod validation, friendly 401/409 messages, "session expired" notice |
| Dashboard | `/` | KPI tiles, revenue sample, last reconciliation run |
| Products | `/products` | infinite list, active filter, "New product" |
| Product | `/products/[id]` | share/copy checkout link, edit (BRL → cents preview), archive |
| New product | `/products/new` | modal form |
| Sales | `/sales` | status filter (paid / partially refunded / refunded) |
| Sale | `/sales/[id]` | customer, notes editor, partial or full refund request |
| Refund requests | `/refund-requests` | pending queue by default |
| Refund request | `/refund-requests/[id]` | approve (confirm + Idempotency-Key) / reject with reason |
| Payment intents | `/payment-intents` | status filter |
| Payment intent | `/payment-intents/[id]` | Pix data, metadata, cancel |
| Refunds | `/refunds`, `/refunds/[id]` | gateway refund status |
| Reconciliation | `/reconciliation`, `/reconciliation/[id]` | Run now, items with the action taken, auto-polling while running |
| More | `/more` | account, links, environment, sign out |

## Known limitations

- The contract has no aggregate/statistics endpoint, so dashboard revenue is computed over the latest 100 sales (the maximum `per_page`) and labelled that way. Counts use the `total` field of the list endpoints.
- The refund-requests list cannot be filtered by sale (the contract has no `sale_id` filter), so the sale screen links to a request only right after creating it.
- Payment-intent metadata is shown read-only. `PATCH /payment-intents/{id}` is wired in the API client but has no UI yet.
- Light theme only.

## License

MIT
