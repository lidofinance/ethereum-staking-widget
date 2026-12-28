import { type Token, TOKEN_SYMBOLS } from 'consts/tokens';

export type { TokenSymbol } from 'consts/tokens';

export const getTokenSymbol = (token: string) =>
  TOKEN_SYMBOLS[token.toLowerCase() as Token] ?? token;
