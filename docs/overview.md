# Lido Ethereum Staking Widget — Project Overview

## What is this?

**Lido Ethereum Liquid Staking Widget** — a web interface for the Lido protocol: staking, wrap, withdrawals, rewards, earn vaults, swap and portfolio.

It is a Vite single-page app (React Router) with a small Fastify api. It is deployed as two containers (nginx web pod + api pod) and as a static bundle on IPFS.

## Quick orientation

- Package manager: **yarn 4** (see `packageManager` in `package.json`)
- Node: v20+ (CI builds on Node 24)
- Web app: `yarn dev:web`, api: `yarn workspace api dev`, both: `yarn dev`

## Key directories

- `app/` — SPA entry, router and route components
- `features/` — product slices (staking, earn, swap, portfolio, settings, ipfs, qa-debug)
- `modules/` — domain code shared by features (`web3`, `dexes`, `l2-staking`, `mellow-meta-vaults`)
- `providers/` — React context providers
- `shared/` — reusable components and hooks
- `config/` — application configuration (ConfigProvider, feature flags, networks, runtime env)
- `consts/` — constants (chains, API endpoints, react-query strategies)
- `networks/*.json` — contract addresses per network
- `abi/` — smart contract ABIs
- `server/` — the Fastify api (workspace `api`): `/api/*` routes
- `infra/nginx/` — web pod config and its entrypoint (CSP, runtime env)
- `scripts/vite/` — Vite plugins (prerender helpers, runtime env, IPFS head)
- `REMOTE_CONFIG_MANIFEST.json` — remote config (feature switches per chain, vault configs, CIDs)

## Detailed docs

- [Architecture & patterns](./architecture.md)
- [Features & flows](./features.md)
- [Config & env vars](./config.md)
- [Testing](./testing.md)
