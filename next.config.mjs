import { createRequire } from 'node:module';
import { fileURLToPath } from 'url';
import buildDynamics from './scripts/build-dynamics.mjs';
import { logEnvironmentVariables } from './scripts/log-environment-variables.mjs';
import generateBuildId from './scripts/generate-build-id.mjs';
import { startupCheckRPCs } from './scripts/startup-checks/rpc.mjs';
import { logChainEnvsWarning } from './scripts/supported-chains.mjs';
import { startupCheckValidationFile } from './scripts/startup-checks/validation-file.mjs';
import { startupCheckManifestFile } from './scripts/startup-checks/config-manifest.mjs';
import {
  CACHE_CONTROL_HEADER,
  CACHE_CONTROL_VALUE,
} from './scripts/cache-control.mjs';

const require = createRequire(import.meta.url);

logEnvironmentVariables();
logChainEnvsWarning(process.env);
buildDynamics();

if (process.env.RUN_STARTUP_CHECKS === 'true') {
  // next.config is plain ESM loaded before the build, so it cannot import the
  // TS config — keep this in sync with USER_AGENT in config/groups/app.ts
  void startupCheckRPCs({
    userAgent: `lido-staking-widget/${require('./build-info.json').version}`,
  });
  void startupCheckValidationFile();
  void startupCheckManifestFile();
}

// https://nextjs.org/docs/pages/api-reference/next-config-js/basePath
const basePath = process.env.BASE_PATH;

const developmentMode = process.env.NODE_ENV === 'development';
const isIPFSMode = process.env.IPFS_MODE === 'true';
const devnetOverrides = process.env.DEVNET_OVERRIDES;

export const WIDGET_PAGES = [
  '/',
  '/wrap',
  '/wrap/unwrap',
  '/rewards',
  '/withdrawals/request',
  '/withdrawals/claim',
  '/earn',
  '/earn/strategy/deposit',
  '/earn/strategy/withdraw',
  '/earn/dvv/deposit',
  '/earn/dvv/withdraw',
  '/earn/ggv/deposit',
  '/earn/ggv/withdraw',
  '/earn/usd/deposit',
  '/earn/usd/withdraw',
  '/earn/eth/deposit',
  '/earn/eth/withdraw',
  '/swap',
];

// cache control: the header name and value live in scripts/cache-control.mjs
export const CACHE_CONTROL_PAGES = [
  ...WIDGET_PAGES,
  '/manifest.json',
  '/favicon:size*',
  '/runtime/window-env.js',
  // unhashed public assets referenced from _document and feature code
  '/apple-touch-icon.png',
  '/lido-preview.png',
  '/bells.mp3',
];

// Required lazily: @next/bundle-analyzer is a devDependency and the production
// image ships prod deps only, but next.config.mjs is also loaded at runtime.
const withBundleAnalyzer = process.env.ANALYZE_BUNDLE
  ? require('@next/bundle-analyzer')({ enabled: true })
  : (nextConfig) => nextConfig;

export default withBundleAnalyzer({
  basePath,
  generateBuildId,
  // separate build dir for a second dev server (e.g. fork e2e)
  distDir: process.env.NEXT_DIST_DIR || '.next',

  // Disable the built-in Next.js Image Optimization endpoint to prevent
  // requests from reaching the image optimizer. This app does not use `next/image`.
  images: {
    loader: 'custom',
  },

  // IPFS next.js configuration reference:
  // https://github.com/Velenir/nextjs-ipfs-example
  trailingSlash: !!isIPFSMode,
  assetPrefix: isIPFSMode ? './' : undefined,

  // IPFS version has hash-based routing,
  // so we provide only index.html in ipfs version
  exportPathMap: isIPFSMode
    ? () => ({ '/': { page: '/[[...slug]]' } })
    : undefined,

  eslint: {
    ignoreDuringBuilds: true,
  },
  compiler: {
    styledComponents: true,
  },
  experimental: {
    // Fixes a build error with importing Pure ESM modules, e.g. reef-knot
    // Some docs are here:
    // https://github.com/vercel/next.js/pull/27069
    // You can see how it is actually used in v12.3.4 here:
    // https://github.com/vercel/next.js/blob/v12.3.4/packages/next/build/webpack-config.ts#L417
    // Presumably, it is true by default in next v13 and won't be needed
    esmExternals: true,
    newNextLinkBehavior: true,
  },
  webpack(config) {
    // Fixes an issue with ox package which is a part of viem
    // ox contains dynamic imports and webpack throws a warning for this type of imports
    config.module.exprContextCritical = false;

    config.module.rules.push(
      // Teach webpack to import svg and md files.
      // The `issuer` restricts SVG-as-React-component transformation to imports
      // from JS/TS code only. SVGs referenced from CSS (e.g. url(...) inside
      // @lidofinance/lido-app-ui styles) fall through to Next.js built-in
      // asset handling instead of being broken by svgr.
      // Mirrors svgr's default SVGO config (preset-default + prefixIds) with
      // one override: `removeViewBox` is disabled, because SVGO strips `viewBox`
      // when it equals `0 0 <width> <height>`, which breaks scaling whenever
      // the icon is resized via CSS or width/height props. `prefixIds` must
      // stay, otherwise minified ids (`#a`, `#b`) collide between icons on
      // the same page and clipPath/gradient references resolve to the wrong element.
      {
        test: /\.svg$/,
        issuer: /\.[jt]sx?$/,
        use: [
          {
            loader: '@svgr/webpack',
            options: {
              svgoConfig: {
                plugins: [
                  {
                    name: 'preset-default',
                    params: { overrides: { removeViewBox: false } },
                  },
                  'prefixIds',
                ],
              },
            },
          },
          'url-loader',
        ],
      },
      {
        test: /\.md$/,
        use: 'raw-loader',
      },

      // Strips TS with current Babel so the code can use syntax Next 12's
      // bundled Babel 7.18 cannot parse (see the loader). Listed before the
      // preprocessor rule: matched loaders run last-listed first, so this
      // runs after the preprocessor and before Next's own Babel loader
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        use: [
          {
            loader: fileURLToPath(
              new URL(
                'scripts/webpack/strip-types-loader.cjs',
                import.meta.url,
              ),
            ),
          },
        ],
      },

      // Needs for `Conditional Compilation`,
      // because we have differences in source code of IPFS widget and NOT IPFS widget
      {
        test: /\.(t|j)sx?$/,
        use: [
          {
            loader: 'webpack-preprocessor-loader',
            options: {
              params: {
                IPFS_MODE: isIPFSMode,
              },
            },
          },
        ],
      },

      // Handle JSON imports with 'with' assertions syntax from node_modules
      // by removing the assertions, because next v12 does not support them, which causes build error.
      // Specifically targeting affected modules here
      {
        test: /node_modules\/@base-org\/account.*\.js$/,
        use: {
          loader: 'string-replace-loader',
          options: {
            search: 'with\\s*\\{\\s*type:\\s*[\'"]json[\'"]\\s*\\}',
            replace: '',
            flags: 'g',
          },
        },
      },
    );

    config.resolve.fallback = {
      // Fixes warning about missing dependency @react-native-async-storage/async-storage,
      // which comes from @metamask/sdk v0.33.1
      // See https://github.com/MetaMask/metamask-sdk/issues/1376
      '@react-native-async-storage/async-storage': false,
      // These wallet connectors are not used on the widget and are optional in wagmi v3,
      // but webpack still tries to resolve them, causing warnings about missing dependencies.
      porto: false,
      '@gemini-wallet/core': false,
      '@base-org/account': false,
      accounts: false,
      // Optional peer of viem >=2.57.16 (viem/tempo -> mppx/client), reached via
      // wagmi/connectors -> @wagmi/core/tempo. Not installed and not used by the
      // widget; fallback applies only when resolution fails, scoped to mppx.
      mppx: false,
      'mppx/client': false,
    };

    // Alias exact 'zod' imports to a wrapper that disables Zod's eval-based JIT
    // as a side-effect on first import, before any schema parsing can occur.
    // The $ suffix makes this an exact match, leaving 'zod/mini', 'zod/v4', etc. alone.
    config.resolve.alias['zod$'] = fileURLToPath(
      new URL('utils/zod-setup.ts', import.meta.url),
    );

    return config;
  },
  async headers() {
    return [
      {
        // Apply these headers to all routes in your application.
        source: '/(.*)',
        headers: [
          {
            key: 'x-dns-prefetch-control',
            value: 'on',
          },
          // This header is overwritten by CF, but we still align value just in case.
          // 31536000 (1 year) is the minimum required by hstspreload.org.
          {
            key: 'strict-transport-security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            key: 'referrer-policy',
            value: 'same-origin',
          },
          {
            key: 'x-content-type-options',
            value: 'nosniff',
          },
          // if attack is detected, it's filtered but page is still rendered
          { key: 'x-xss-protection', value: '1; mode=block' },
          { key: 'x-download-options', value: 'noopen' },
          { key: 'x-permitted-cross-domain-policies', value: 'none' },

          {
            key: 'cross-origin-opener-policy',
            value: 'same-origin-allow-popups',
          },

          {
            key: 'Permissions-Policy',
            value: [
              'camera=()',
              'microphone=()',
              'geolocation=()',
              'payment=()',
              'accelerometer=()',
              'gyroscope=()',
              'magnetometer=()',
              'display-capture=()',
              'encrypted-media=()',
              'serial=()',
              'xr-spatial-tracking=()',
              'browsing-topics=()',
              // Allow for the page itself; hardware wallets (Ledger/Trezor) may need these
              'usb=(self)',
              'bluetooth=(self)',
              'hid=(self)',
              'autoplay=(self)',
              'fullscreen=(self)',
              'picture-in-picture=(self)',
            ].join(', '),
          },
          // DISABLED but left for future consideration
          // Reporting API — defines the group referenced by CSP, COOP, COEP, NEL(consider for future)
          // Unavailable due to next.js and docker environment limitations
          // When available also add ';report-to=csp-endpoint' to COOP and COEP headers
          // {
          //   key: 'reporting-endpoints',
          //   value: `csp-endpoint="${process.env.CSP_REPORT_URI}"`,
          // }
          // COEP is great for cross-origin isolation but most resources lack correct CORP response headers
          // {
          //   key: 'cross-origin-embedder-policy',
          //   value: 'credentialless',
          // },
        ],
      },
      {
        // required for gnosis save apps
        source: '/manifest.json',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        // required for CoW widget iframe (swap.cow.fi) to fetch token lists cross-origin as a fallback
        source: '/token-lists/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, HEAD, OPTIONS' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
          { key: 'X-Robots-Tag', value: 'noindex' },
          { key: CACHE_CONTROL_HEADER, value: CACHE_CONTROL_VALUE },
        ],
      },
      ...CACHE_CONTROL_PAGES.map((page) => ({
        source: page,
        headers: [{ key: CACHE_CONTROL_HEADER, value: CACHE_CONTROL_VALUE }],
      })),
    ];
  },
  redirects: () => [
    {
      source: '/withdrawals',
      destination: '/withdrawals/request',
      permanent: false,
    },
    // Legacy vaults are closed for deposits. Keep in sync with EARN_LEGACY_VAULTS.
    {
      source: '/earn/:vault(strategy|ggv|dvv)/deposit',
      destination: '/earn/:vault/withdraw',
      permanent: false,
    },
  ],

  // ATTENTION: If you add a new variable you should declare it in `global.d.ts`
  serverRuntimeConfig: {
    // https://nextjs.org/docs/pages/api-reference/next-config-js/basePath
    basePath,
    developmentMode,
    devnetOverrides,

    defaultChain: process.env.DEFAULT_CHAIN,
    manifestOverride: process.env.MANIFEST_OVERRIDE,
    configManifestPath: process.env.CONFIG_MANIFEST_PATH,
    // ETH rpcs
    rpcUrls_1: process.env.EL_RPC_URLS_1,
    rpcUrls_17000: process.env.EL_RPC_URLS_17000,
    rpcUrls_11155111: process.env.EL_RPC_URLS_11155111,
    rpcUrls_560048: process.env.EL_RPC_URLS_560048,
    // Optimism rpcs
    rpcUrls_10: process.env.EL_RPC_URLS_10,
    rpcUrls_11155420: process.env.EL_RPC_URLS_11155420,
    // Unichain rpcs
    rpcUrls_130: process.env.EL_RPC_URLS_130,
    rpcUrls_1301: process.env.EL_RPC_URLS_1301,
    // Base rpcs
    rpcUrls_8453: process.env.EL_RPC_URLS_8453,
    // Linea rpcs
    rpcUrls_59144: process.env.EL_RPC_URLS_59144,
    // Arbitrum rpcs
    rpcUrls_42161: process.env.EL_RPC_URLS_42161,

    cspTrustedHosts: process.env.CSP_TRUSTED_HOSTS,
    cspReportUri: process.env.CSP_REPORT_URI,
    cspReportOnly: process.env.CSP_REPORT_ONLY,

    rateLimit: process.env.RATE_LIMIT,
    rateLimitTimeFrame: process.env.RATE_LIMIT_TIME_FRAME,

    ethAPIBasePath: process.env.ETH_API_BASE_PATH,
    p2pLambdaAPIKey: process.env.P2P_LAMBDA_API_KEY,
    p2pLambdaDisabled: process.env.P2P_LAMBDA_DISABLED,
    rewardsBackendAPI: process.env.REWARDS_BACKEND,
    validationAPI: process.env.VALIDATION_SERVICE_BASE_PATH,
    validationFilePath: process.env.VALIDATION_FILE_PATH,
  },

  // ATTENTION: If you add a new variable you should declare it in `global.d.ts`
  publicRuntimeConfig: {
    basePath,
    developmentMode,
    collectMetrics: process.env.COLLECT_METRICS === 'true',
  },
});
