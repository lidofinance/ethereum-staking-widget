import { LIDO_TOKENS } from '@lidofinance/lido-ethereum-sdk/common';

// A list of all tokens used in the app,
// where the key is the token in lowercase and the value is also the token in lowercase
export const TOKENS = {
  // Lido tokens
  eth: 'eth',
  steth: 'steth',
  wsteth: 'wsteth',
  unsteth: 'unsteth',
  // Earn tokens
  gg: 'gg',
  dvsteth: 'dvsteth',
  streth: 'streth',
  earneth: 'earneth',
  earnusd: 'earnusd',
  // 3rd party tokens
  weth: 'weth',
  usdc: 'usdc',
  usdt: 'usdt',
  usde: 'usde',
} as const;

export type Token = keyof typeof TOKENS;

// Token symbol defines the display name for the token, which will be used in the UI
export const TOKEN_SYMBOLS = {
  eth: LIDO_TOKENS.eth,
  steth: LIDO_TOKENS.steth,
  wsteth: LIDO_TOKENS.wsteth,
  unsteth: LIDO_TOKENS.unsteth,
  weth: 'WETH',
  gg: 'GG',
  dvsteth: 'DVstETH',
  streth: 'strETH',
  earneth: 'earnETH',
  earnusd: 'earnUSD',
  usdc: 'USDC',
  usdt: 'USDT',
  usde: 'USDe',
} as const satisfies Record<Token, string>;

export type TokenSymbols = typeof TOKEN_SYMBOLS;
export type TokenSymbol = (typeof TOKEN_SYMBOLS)[Token];

// Tokens not listed here have 18 decimals
export const TOKEN_DECIMALS = {
  usdc: 6,
  usdt: 6,
} as const satisfies Partial<Record<Token, number>>;
