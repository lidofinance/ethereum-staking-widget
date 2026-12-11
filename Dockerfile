ARG DHI_NODE_IMAGE=docker.io/lidofinance/dhi-node
ARG NODE_VERSION=24.22.3
ARG ALPINE_VERSION=3.24

ARG DHI_DEV_DIGEST=sha256:665a173e7d07f3707c68311c6722c91a4524eb7ffd09fe8f400f62fa12d81fd8
ARG DHI_RUNTIME_DIGEST=sha256:4544851709621aa77a18134101ef4cd6af39233cf57bdfe2adcc17e2e72866db

# Full dependency tree. Kept in its own stage so editing source does not
# re-install. --mode=skip-build: the optional native modules (bufferutil,
# utf-8-validate, keccak, unrs-resolver) have no toolchain here and are not
# needed at runtime.
FROM ${DHI_NODE_IMAGE}:${NODE_VERSION}-alpine${ALPINE_VERSION}-dev@${DHI_DEV_DIGEST} AS deps

WORKDIR /app

# .yarn/releases is the committed yarn pinned by yarnPath in .yarnrc.yml;
# the Yarn launcher from the DHI dev image delegates to it
COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn/releases .yarn/releases

RUN YARN_HTTP_RETRY=0 \
    YARN_NETWORK_CONCURRENCY=5 \
    YARN_HTTP_TIMEOUT=120000 \
    yarn install --immutable --mode=skip-build \
    && yarn cache clean --all

# Production-only tree for the final image. Independent of `deps` (it needs the
# manifests only) so BuildKit builds both installs in parallel. The root
# postinstall is husky, a devDependency — drop it so the install does not fail.
FROM ${DHI_NODE_IMAGE}:${NODE_VERSION}-alpine${ALPINE_VERSION}-dev@${DHI_DEV_DIGEST} AS prod-deps

WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn/releases .yarn/releases

RUN node -e "const p=require('./package.json'); delete p.scripts.postinstall; require('fs').writeFileSync('package.json', JSON.stringify(p, null, 2))" \
  && YARN_HTTP_RETRY=0 \
     YARN_NETWORK_CONCURRENCY=5 \
     YARN_HTTP_TIMEOUT=120000 \
     YARN_ENABLE_SCRIPTS=false \
     yarn workspaces focus --production --all \
  && yarn cache clean --all

FROM ${DHI_NODE_IMAGE}:${NODE_VERSION}-alpine${ALPINE_VERSION}-dev@${DHI_DEV_DIGEST} AS build

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Remove build-only webpack cache and prepare the runtime env directory.
# public/runtime is excluded by .dockerignore and generated on startup.
RUN NODE_NO_BUILD_DYNAMICS=true yarn build \
    && rm -rf /app/.next/cache /app/public/runtime \
    && mkdir -p /app/public/runtime

# Minimal DHI runtime image
FROM ${DHI_NODE_IMAGE}:${NODE_VERSION}-alpine${ALPINE_VERSION}@${DHI_RUNTIME_DIGEST} AS base

ARG BASE_PATH=""
ARG SUPPORTED_CHAINS="1"
ARG DEFAULT_CHAIN="1"

ENV NEXT_TELEMETRY_DISABLED=1 \
  BASE_PATH=$BASE_PATH \
  SUPPORTED_CHAINS=$SUPPORTED_CHAINS \
  DEFAULT_CHAIN=$DEFAULT_CHAIN

WORKDIR /app

# Production dependencies only — devDependencies never reach the final image.
COPY --from=prod-deps /app/node_modules ./node_modules
# node must own .next: ISR revalidation writes back into .next/server/pages
# wherever the root filesystem is writable (the docker/compose deploys)
COPY --from=build --chown=1000:1000 /app/.next ./.next
COPY --from=build --chown=1000:1000 /app/public ./public
COPY --from=build /app/build-info.json ./build-info.json
# Runtime entrypoints: next.config.mjs is re-evaluated by the custom server,
# pulling in scripts/ and env-dynamics. package.json for `"type": "module"`.
# No yarn at runtime: the CMD runs node directly, so the lockfile, .yarnrc.yml
# and the vendored release stay in the build stages.
COPY --from=build /app/package.json ./
COPY --from=build /app/server.mjs /app/next.config.mjs /app/env-dynamics.mjs /app/next-logger.config.cjs ./
COPY --from=build /app/scripts ./scripts

EXPOSE 3000

# DHI runtime has no shell or wget.
# Keep for compatibility with legacy infrastructure.
HEALTHCHECK --interval=10s --timeout=3s \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || '3000') + '/api/health', { signal: AbortSignal.timeout(2500) }).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

# DHI runtime already runs as non-root (UID/GID 1000:1000).
CMD ["node", "--no-warnings=ExperimentalWarning", "scripts/entrypoint-prod.mjs"]
