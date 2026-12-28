import { TOKEN_DECIMALS, type Token } from 'consts/tokens';

const DEFAULT_DECIMALS = 18;

const decimalsByToken: Partial<Record<Token, number>> = TOKEN_DECIMALS;

export const getTokenDecimals = (token?: string): number =>
  decimalsByToken[token?.toLowerCase() as Token] ?? DEFAULT_DECIMALS;
