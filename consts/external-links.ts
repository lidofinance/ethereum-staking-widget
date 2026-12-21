import { config } from 'config';

// Lido sites

/** the header's More menu and the mobile menu */
export const LIDO_LINKS = [
  { label: 'Lido.fi', testId: 'lidoFiLink', href: config.rootOrigin },
  {
    label: 'Institutional',
    testId: 'institutionalLink',
    href: `${config.rootOrigin}/institutional`,
  },
  {
    label: 'Governance',
    testId: 'governanceLink',
    href: `${config.rootOrigin}/governance`,
  },
  {
    label: 'How Lido works',
    testId: 'howLidoWorksLink',
    href: `${config.rootOrigin}/how-lido-works`,
  },
  { label: 'Blog', testId: 'blogLink', href: config.blogOrigin },
  { label: 'Support', testId: 'supportLink', href: config.helpOrigin },
];

// socials

export const X_URL = 'https://x.com/LidoFinance';
export const TELEGRAM_URL = 'https://t.me/lidofinance';
export const DISCORD_URL = 'https://discord.com/invite/lido';

// this repo and its remote config

export const GITHUB_REPO_URL =
  'https://github.com/lidofinance/ethereum-staking-widget';

export const GITHUB_RAW_MAIN_PATH =
  'https://raw.githubusercontent.com/lidofinance/ethereum-staking-widget/main';

// for dev and local testing you can set VITE_DANGEROUS_DEV_ONLY_OVERRIDE_IPFS_CONFIG_PATH
// to 'http://localhost:3000/runtime/IPFS.json' and have file at /public/runtime/IPFS.json
// This is dangerous behavior so not usual env delivery is used and invariant
// is present. (Was NEXT_PUBLIC_* — Vite inlines import.meta.env at build.)
const IPFS_MANIFEST_URL_OVERRIDE = import.meta.env
  .VITE_DANGEROUS_DEV_ONLY_OVERRIDE_IPFS_CONFIG_PATH as string | undefined;

// NB: pinned IPFS builds read IPFS.json from main indefinitely — keep both files in sync
export const REMOTE_CONFIG_MANIFEST_URL =
  IPFS_MANIFEST_URL_OVERRIDE ||
  GITHUB_RAW_MAIN_PATH + '/REMOTE_CONFIG_MANIFEST.json';
