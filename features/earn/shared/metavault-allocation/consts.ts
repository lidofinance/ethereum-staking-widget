export const METAVAULT_CHART_ORIGIN = 'https://api.mellow.finance';

export const MIN_ALLOCATION_DISPLAY_PERCENT = 0.1;

// Colours by position. The list repeats if there are more entries.
export const CHART_COLORS = [
  'var(--lido-app-ui-color-chart-01)',
  'var(--lido-app-ui-color-chart-02)',
  'var(--lido-app-ui-color-chart-03)',
  'var(--lido-app-ui-color-chart-04)',
  'var(--lido-app-ui-color-chart-05)',
  'var(--lido-app-ui-color-chart-06)',
  'var(--lido-app-ui-color-chart-07)',
  'var(--lido-app-ui-color-chart-08)',
  'var(--lido-app-ui-color-chart-09)',
  'var(--lido-app-ui-color-chart-10)',
] as const;

export const getChartColor = (index: number): string =>
  CHART_COLORS[index % CHART_COLORS.length];

// Summary entries keep one colour. The positional colours do not use them.
export const AVAILABLE_COLOR = 'var(--lido-app-ui-color-chart-12)';
export const PENDING_COLOR = 'var(--lido-app-ui-color-chart-11)';
export const OTHERS_COLOR = 'var(--lido-app-ui-color-text-secondary)';

// The bar shows Others under this name.
export const UNATTRIBUTED_LABEL = 'Unattributed';

export const AVAILABLE_TIP =
  'The amount of tokens available for withdrawals, pending allocation to new strategies, and reserved for liquidity needs';
export const OTHER_TIP =
  'The amount of a newly allocated position. Detailed data will be provided soon';
export const PENDING_TIP =
  'The amount of tokens in the process of being deposited to the vault';

// Keys match the `protocol` field of the Mellow allocation API.
export const PROTOCOL_LABELS: Record<string, string> = {
  aave: 'Aave',
  aura: 'Aura',
  axis: 'Axis',
  balancer: 'Balancer',
  cap: 'Cap',
  ethena: 'Ethena',
  'ether-fi': 'ether.fi',
  etherfi: 'ether.fi',
  fluid: 'Fluid',
  kelp: 'Kelp',
  lido: 'Lido',
  maple: 'Maple',
  mellow: 'Mellow',
  'mellow-core-vault': 'Mellow vault',
  'mellow-dvv': 'Mellow DVV',
  'mellow-earnusd': 'earnUSD vault',
  morpho: 'Morpho',
  pendle: 'Pendle',
  resolv: 'Resolv',
  spark: 'Spark',
  strata: 'Strata',
  tenor: 'Tenor',
  treehouse: 'Treehouse',
  twyne: 'Twyne',
  uniswap: 'Uniswap',
  veda: 'Veda',
  nethermind: 'Nethermind',
};

// Keys match the `chain` field of the Mellow allocation API.
export const NETWORK_LABELS: Record<string, string> = {
  arbitrum: 'Arbitrum',
  avalanche: 'Avalanche',
  base: 'Base',
  ethereum: 'Ethereum',
  mantle: 'Mantle',
  'mega-eth': 'MegaETH',
  megaeth: 'MegaETH',
  monad: 'Monad',
  optimism: 'Optimism',
  plasma: 'Plasma',
  robinhood: 'Robinhood',
};

export const BASE_ALLOCATION_LABEL_ALLOWLIST = [
  'aave',
  'aura',
  'earnusd',
  'earnusdc',
  'earnusde',
  'eth',
  'ethena',
  'gho',
  'levered',
  'lido',
  'main',
  'mantle',
  'maple',
  'metamorpho',
  'morpho',
  'plasma',
  'pt',
  'pt_srusde',
  'pyusd',
  'reusd',
  'rseth',
  'sentora',
  'spark',
  'sparklend',
  'strategy',
  'susde',
  'syrup',
  'syrupusdt',
  'twyne',
  'usd',
  'usdc',
  'usde',
  'usdt',
  'usdt0',
  'weth',
  'wsteth',
  'ggv',
  'boring',
  'queue',
  'boringqueue',
  'susde',
  'withdrawal',
  'requests',
] as const;

export const getAllocationLabelAllowlist = (
  configuredWords: readonly string[],
): string[] => [
  ...new Set([...BASE_ALLOCATION_LABEL_ALLOWLIST, ...configuredWords]),
];

type SubvaultWithTip = 'earnusdc' | 'ggv' | 'streth';
const USDC_VAULT_TIP =
  'A strategy designed to amplify USD yield by combining low-risk and highly liquid stablecoin strategies with carefully selected DeFi strategies.';
const GGV_VAULT_TIP =
  'A legacy vault in its final stage, existing positions are being safely migrated to EarnETH.';
const STRATEGY_VAULT_TIP =
  'A professionally curated strategy by Mellow, built around battle-tested DeFi protocols designed to perform steadily across all market conditions.';

export const SUBVAULTS_TIP_BY_ID: {
  [key in SubvaultWithTip]: string;
} = {
  earnusdc: USDC_VAULT_TIP,
  ggv: GGV_VAULT_TIP,
  streth: STRATEGY_VAULT_TIP,
};
