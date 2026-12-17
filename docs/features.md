# Features & Pages

## Pages (routes)

Routes are declared in `app/router.tsx`.

| Route                                           | Component                          | Description                             |
| ----------------------------------------------- | ---------------------------------- | --------------------------------------- |
| `/`                                             | `features/staking` (StakeCardPage) | Stake form                              |
| `/stake/withdraw`                               | `features/staking` (StakeCardPage) | Request and claim ETH withdrawals       |
| `/stake/wrap`                                   | `app/routes/stake-wrap.tsx`        | Wrap/Unwrap stETH ↔ wstETH              |
| `/stake/rewards`                                | `app/routes/stake-rewards.tsx`     | Staking rewards history by address      |
| `/swap`                                         | `app/routes/swap.tsx`              | Swap (CoW widget)                       |
| `/earn`                                         | `app/routes/earn.tsx`              | Earn vaults list                        |
| `/earn/:vault`                                  | `app/routes/earn-vault-redirect`   | Redirect to the vault's default action  |
| `/earn/:vault/:action`                          | `app/routes/earn-vault-action`     | Vault deposit / withdraw                |
| `/portfolio`, `/portfolio/activity`             | `app/routes/portfolio.tsx`         | Positions and activity of the wallet    |
| `/portfolio/token/:id`                          | `app/routes/portfolio.tsx`         | Portfolio with a token's details open   |
| `/settings`                                     | `app/routes/settings.tsx`          | RPC settings (IPFS build, or a QA flag) |
| `/wrap`, `/withdrawals/*`, `/rewards`, `/stake` | redirect loaders                   | Old URLs: redirect to the page above    |

The four stake routes share `StakingLayout` (`features/staking`); `/` and `/stake/withdraw` are one `StakeCardPage` in the entry chunk, wrap and rewards are lazy chunks.

Legacy vaults (GGV, DVV, STG) are closed for deposits: their deposit URL redirects to withdraw.

## Features (features/)

### staking/

The stake section, one layout for four pages:

- `stake/` — submit ETH to the Lido pool, receive stETH or wstETH (L1 and supported L2)
- `withdrawal/` — withdrawal request (queue or DEX) and claim; queue position and wait time
- `wrap/` — wrap stETH → wstETH and unwrap
- `rewards/` — rewards history by wallet address, export
- `banners/`, `stats/`, `position/`, `faq/` — parts of the page shared by the four forms
- `routing/` — the stake paths and the redirects from old URLs

### earn/

Earn vaults:

- ETH and USD vaults: deposit and withdraw
- GGV, DVV, STG: legacy, withdraw only
- Vault details: APY, TVL, position

### swap/

Token swap through the CoW widget in an iframe; guards live in `modules/dexes`.

### portfolio/

Wallet positions (Lido and other tokens), rewards and transaction history. Data comes from `/api/portfolio/*`.

### settings/

RPC settings form.

### ipfs/

IPFS info box, RPC and CSP checks, and the security status banner (also shown in the web build: an unsafe app version or a blocked address).

### qa-debug/

QA debug drawer: feature flags, localStorage mocks, config snapshot. Active only with `ENABLE_QA_HELPERS=true` (see testing.md).

## Shared

- `shared/components/` — reusable UI components (layout, links, error boundary)
- `shared/hooks/` — common React hooks
- `shared/wallet/` — wallet connection UI
- `shared/transaction-stage-modal/` — transaction status modal
- `shared/hook-form/` — form utilities
- `shared/formatters/` — data formatting utilities
- `shared/faq/` — FAQ drawer and links
