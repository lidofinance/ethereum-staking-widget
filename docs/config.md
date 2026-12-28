# Configuration & Environment Variables

## Runtime env delivery ("one image, many envs")

The web image is built env-free. Browsers get runtime env as a
non-executable JSON data element in the HTML
(`<script type="application/json" id="window-env">`), read into
`window.__env__` by a fixed, CSP-hashed loader. No separately fetchable env
URL → no cache skew against the bundle.

Single source of truth: `config/client-env-manifest.ts` — one entry per env
var (source, transform, zod shape); `ClientEnv = z.infer<…>`. Adding an env
= adding one entry. Producers:

- dev / IPFS build: `scripts/vite/window-env-plugin.ts` (reads `.env.local`);
- k8s web: `infra/nginx/entrypoint.mjs` runs the bundled
  `scripts/window-env-cli.ts` at boot; nginx SSI splices the JSON into
  every HTML response;
- no-window runtimes (vitest, api bundle): fallback in `config/dynamics.ts`.

Only post-transform values ship: presence flags serialize as booleans;
their source values (paths, internal hosts) never reach the browser. The
same zod schema validates both ends — producer output and injected payload.

### Deploy notes (infra)

- Web pod **fails at boot** on env/config errors (duplicate
  `SUPPORTED_CHAINS`, `DEFAULT_CHAIN` not first, CLI failure) or a missing
  `importmap-csp-hash.txt` under enforcing CSP. Crash-loop after deploy ⇒
  check env, not the image.
- `IS_PROD=true` required on production — suppresses the test-env banner
  (previously never delivered to the SPA).
- The `/runtime` emptyDir for `window-env.js` is obsolete.
- Env-only redeploys need no CDN purge — env travels inside the HTML.

Tests: `yarn test:unit` (`config/__tests__/client-env-manifest.test.ts`).
Full stack locally: `docker compose up --build` (README → "Production build
locally").

## Config system

- `config/get-config.ts` — main configuration object
- `server/src/config.ts` — server-only env and secrets (never sent to browser)
- `config/get-preconfig.ts` — pre-initialization config
- `config/provider.tsx` — ConfigProvider (React Context)
- `config/groups/` — config sections (web3, cache, ipfs, etc.)
- `config/feature-flags/` — feature flag definitions
- `config/networks/` — network/chain configuration
- `config/client-env-manifest.ts` — runtime env source of truth (see above)
- CSP is assembled at container boot by `infra/nginx/entrypoint.mjs` (web)
  and at build time by `scripts/vite/ipfs-head-defaults-plugin.ts` (IPFS)

## Key env vars

### RPC

```
EL_RPC_URLS_1=...             # Mainnet RPC (comma-separated, first is primary)
EL_RPC_URLS_11155111=...      # Sepolia
EL_RPC_URLS_560048=...         # Hoodi
PREFILL_UNSAFE_EL_RPC_URLS_*  # For IPFS mode (exposed to client)
```

### Networks

```
SUPPORTED_CHAINS=1,11155111   # Supported chain IDs
DEFAULT_CHAIN=1               # Default network; put first in SUPPORTED_CHAINS,
                              # a wrong order or duplicates are fixed and logged
DEVNET_OVERRIDES=...          # Overrides for devnet
LEND_DEPLOYMENT=...           # Lend deployment of the default chain; empty picks the chain default
LEND_INDEXER_URL=...          # Lend indexer host; empty picks the host of the deployment
```

### External services

```
WALLETCONNECT_PROJECT_ID=...  # WalletConnect v2
REWARDS_BACKEND=...           # Rewards data API, proxied by /api/rewards
REWARDS_BACKEND_BASE_PATH=... # Address of the public rewards API, no path; when set, the browser calls its /api/rewards and not the widget's. IPFS has no other source
P2P_LAMBDA_API_KEY=...        # P2P Lambda key for /api/portfolio/* (unset: routes answer 404)
P2P_LAMBDA_DISABLED=...       # Kill switch: "all" or a list of positions, rewards, history
MATOMO_URL=...                # Analytics
ETH_API_BASE_PATH=...         # Lido eth-api
WQ_API_BASE_PATH=...          # Withdrawals queue API
COWSWAP_WIDGET_BASE_URL=...  # CowSwap widget base URL
```

### Security

```
CSP_TRUSTED_HOSTS=...         # Content Security Policy trusted hosts
CSP_REPORT_ONLY=true/false    # CSP report-only mode
CSP_REPORT_URI=...            # CSP violation reporting endpoint
```

### Feature flags

```
ENABLE_QA_HELPERS=true        # QA debug drawer + localStorage mocks (see testing.md)
QA_GEO_COUNTRY=DE             # Stand-in country for /api/geo without Cloudflare
IPFS_MODE=true                # IPFS distribution mode
COLLECT_METRICS=true          # Enable Prometheus metrics
RUN_STARTUP_CHECKS=true       # Health checks on startup
```

With `ENABLE_QA_HELPERS=true` the browser console also gets
`setMockGeoCountry('US')` — it pins the geo country per browser and outranks
both `QA_GEO_COUNTRY` and the real Cloudflare header. No argument clears it.

### Rate limiting

```
RATE_LIMIT=100                # Max requests per time frame
RATE_LIMIT_TIME_FRAME=60      # Time window in seconds
```

### Deployment

```
BASE_PATH=...                 # Vite `base`: the path prefix of the app
NODE_ENV=development|production
PORT=3001                     # api port (default 3001); `vite dev` reads it too (default 3000)
CONFIG_MANIFEST_PATH=...      # Path to a mounted config manifest file (e.g. k8s configmap);
                              # when set, it replaces the remote GitHub manifest and
                              # is served to the browser via /api/config-manifest.
                              # The file is public: never put deployment-private data in it.
```

## REMOTE_CONFIG_MANIFEST.json

Remote config, read from GitHub main by the api (and by the IPFS build directly); the bundled copy is the fallback:

- Feature flags per chain
- Earn vault configuration
- API validation versions
- CID (Content Identifier) for IPFS

`products` holds the switches this version reads. The flat keys next to it (`earnVaults`, `l2Stake`, `pages`, `withdrawalDex`, …) are for released versions that read the same file and do not know `products`: change both together. `config/external-config/__tests__/manifest-legacy-keys.test.ts` checks the Earn vaults, L2 stake, withdrawal and page switches; banners and promos may differ. Remove the flat keys once no released version reads them.

### Release checklist

- **Mounted manifest.** Update the file behind `CONFIG_MANIFEST_PATH` together with the release. The startup check accepts a manifest without `products`: the app starts, but with no Earn vaults, with Portfolio on and Lend off.
- **Docker image.** The root `Dockerfile` and the k8s workflows that use it still build the previous app. Move them to `Dockerfile.web` and `Dockerfile.api` before they build this version.
- **Withdrawal token lists.** `features/staking/withdrawal/withdrawal-dex/cowswap-profile.ts` reads them from the `feature/simple` branch. Point it to `main` once the lists with the L2 entries are there, and before the branch is deleted.

## networks/\*.json

Smart contract addresses per network:

- `networks/mainnet.json`
- `networks/sepolia.json`
- `networks/hoodi.json`
