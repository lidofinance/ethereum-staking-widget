# Architecture & Patterns

## Stack

> Versions below are major versions only. Check `package.json` for exact versions.

- **Vite 8** + **React 18** — single-page app, no SSR
- **React Router 7** — client-side routing
- **Fastify 5** — the api (`server/`)
- **TypeScript 6**
- **wagmi 3** + **viem 2** — Ethereum interaction
- **Reef Knot 9** — wallet connection abstraction with the `@reef-knot/ui-lido` modal
- **@lidofinance/lido-ethereum-sdk 4** — Lido SDK
- **@tanstack/react-query 5** — server state management and caching
- **React Hook Form 7** + **Zod 4** — forms and validation
- **@lidofinance/lido-app-ui** — Lido design system; new UI is built on it
- **styled-components 5** — layout CSS that lido-app-ui props cannot express; being phased out

## App entry and providers

Entry point: `app/main.tsx` mounts the router (`app/router.tsx`). The root route renders `app/router-layout.tsx`, which wraps every page in `providers/index.tsx`:

```
QueryClientProvider (react-query)
  → AppFlagProvider
    → ConfigProvider
      → CookieThemeProvider (lido-app-ui)
        → LidoAppUiProvider (links, toasts)
          → Web3Provider (wagmi + reef-knot)
            → IPFSInfoBoxStatusesProvider
              → InpageNavigationProvider
                → ExternalForbiddenRouteProvider
                  → AddressValidationProvider
```

Providers live inside the router, so they can use router hooks.

## Architectural patterns

### Feature modules (features/)

Vertical slices: each folder contains everything for its feature —
components, hooks, utilities, types. Other code imports a slice through its barrel index file.

### Routing

- Routes are declared in `app/router.tsx`; route components are in `app/routes/`.
- The web build uses a browser router. The IPFS build uses a hash router, because an IPFS gateway serves static files under a path prefix.
- Pages before the staking rework (`/wrap`, `/withdrawals/*`, `/rewards`) redirect to their `/stake/*` page and keep the query.
- In-app links go through `LocalLink` / `useLocalNavigate` (`shared/components/local-link`). They keep the embed and product query params.
- A route that is off (remotely, by URL product params or at runtime) redirects home: `providers/external-forbidden-route.tsx`.

### SEO

The build prerenders only the `<head>` of each route (`scripts/prerender.ts`, route list in `shared/seo.ts`). The body is always rendered in the browser.

### Custom hooks

- Data: `useQuery` / `useMutation` from react-query
- Web3: hooks in `modules/web3/hooks/`
- Forms: `useFormContext`, `useWatch` (React Hook Form)
- Link params (`?amount=`, `?ref=`, `?tokenIn=` …): `shared/hooks/use-query-values-form.ts`. A param that is in the URL twice is ignored.

### Transaction flow

1. Form → validation (zod)
2. Transaction modal opens (`shared/transaction-stage-modal/`)
3. Approval or permit step (if allowance is required)
4. Transaction submission
5. Waiting for confirmation

Account Abstraction (EIP-5792 batches) is supported via reef-knot.

In the staking forms "Try again" repeats a submit only for the same account and token pair. Otherwise it closes the modal (`features/staking/utils/form-routes/use-same-attempt-retry.ts`).

### Multi-network support

- Chain configuration: `config/networks/`
- Contract addresses per network: `networks/mainnet.json`, `networks/sepolia.json`, etc.
- RPC per chain via env vars: `EL_RPC_URLS_{CHAIN_ID}`
- `DEFAULT_CHAIN` and `SUPPORTED_CHAINS` are normalized the same way for the browser and the api (`scripts/supported-chains.mjs`): the default chain goes first, each chain once.

### Feature flags and remote config

- `config/feature-flags/` — local flags (QA)
- `config/external-config/` — the remote manifest: product and feature switches
- The web build reads the manifest from its own api (`/api/config-manifest`); nginx also embeds it into the HTML. The IPFS build reads it from GitHub.
- `REMOTE_CONFIG_MANIFEST.json` — the bundled fallback
- Switches can disable whole products and pages

### IPFS mode

- Build: `yarn build:ipfs` (sets `IPFS_MODE=true`), dev: `yarn dev:ipfs`
- One `index.html`, hash routing, relative asset URLs, CSP in a `<meta>` tag at the start of `<head>` (`scripts/vite/ipfs-head-defaults-plugin.ts`)
- There is no api: RPC URLs come from the user settings or `PREFILL_UNSAFE_EL_RPC_URLS_*`, rewards are read from `REWARDS_BACKEND_BASE_PATH`, Earn, Swap and Portfolio are off
- Code paths check `config.ipfsMode`

### API (server/)

Fastify routes in `server/src/routes/`:

- `/api/health`, `/api/readiness`
- `/api/metrics` — Prometheus metrics
- `/api/rpc` — RPC proxy (hides RPC credentials, method allowlist; `eth_call` and gas estimates only for known contracts, with limited gas: `server/src/utils/limit-call-gas.ts`)
- `/api/config-manifest` — remote config
- `/api/rewards` — rewards backend proxy; the browser uses it when `REWARDS_BACKEND_BASE_PATH` is not set
- `/api/validation` — address validation
- `/api/geo` — visitor country availability
- `/api/portfolio/positions | rewards | transactions` — portfolio data over the P2P Lambda API (`server/src/portfolio/`)
- `/api/csp-report`

Rate limiting is a Fastify plugin (`server/src/plugins/rate-limit.ts`). It counts by the Cloudflare client address, or by the socket peer without it. IPv6 counts by /64, and by /48 with a higher limit. Server-only env is in `server/src/config.ts`.

Request logs carry the method, the path without the query, and the status (`server/src/logger.ts`).

### Web pod (infra/nginx/)

nginx serves the static build and proxies `/api/` to the api pod. Scripts, styles and SVGs are compressed at build time (`scripts/compress-assets.mjs`); HTML is compressed per response, after nginx fills in the public origin. `infra/nginx/entrypoint.mjs` builds the CSP header and the runtime env at container boot.

### Data fetching

- React Query — caching, revalidation
- Strategies defined in `modules/query/strategies.ts`

## Blockchain integrations

### Supported networks

Defined in `config/chains.ts`:

- **L1:** Mainnet (1), Sepolia (11155111), Hoodi (560048)
- **L2 with wrap:** Optimism (10), Optimism Sepolia (11155420), Unichain (130), Unichain Sepolia (1301)
- **L2 with stake:** Optimism (10), Base (8453), Linea (59144), Arbitrum (42161)

Staking pages accept every Lido chain; each form checks what its chain supports. Withdrawals and Earn are L1-only.

### Key contracts

- **Lido (stETH)** — core staking contract
- **Lido Locator** — registry of Lido contracts
- **Withdrawal Queue** — ETH withdrawal request queue
- **wstETH / L2wstETH** — non-rebasing wrapper for stETH
- **Earn Vaults** (mainnet only):
  - ETH and USD vaults
  - GGV, DVV, STG — legacy, withdraw only
