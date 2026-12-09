import { config } from 'config';

// Lido sites

export const LEND_URL = 'https://lend.lido.fi';

/** the header's More menu and the mobile menu */
export const LIDO_LINKS = [
  { label: 'Lido.fi', href: config.rootOrigin },
  { label: 'Institutional', href: `${config.rootOrigin}/institutional` },
  { label: 'Governance', href: `${config.rootOrigin}/governance` },
  { label: 'How Lido works', href: `${config.rootOrigin}/how-lido-works` },
  { label: 'Blog', href: config.blogOrigin },
  { label: 'Support', href: config.helpOrigin },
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

// NB: pinned IPFS builds read IPFS.json from main indefinitely — keep both files in sync
export const REMOTE_CONFIG_MANIFEST_URL =
  GITHUB_RAW_MAIN_PATH + '/REMOTE_CONFIG_MANIFEST.json';
