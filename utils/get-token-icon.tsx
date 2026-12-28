import {
  TokenEthScalableIcon,
  TokenWethScalableIcon,
  TokenWstethScalableIcon,
  TokenStethScalableIcon,
  TokenUsdcIcon,
  TokenUsdeIcon,
  TokenUsdtIcon,
  TokenStrethIcon,
  TokenDvstethIcon,
  TokenGGIcon,
  TokenEarnUsdIcon,
  TokenEarnEthIcon,
} from 'assets/earn';
import { TOKENS, type Token, type TokenSymbol } from 'consts/tokens';

import type { ComponentType, SVGProps } from 'react';

type TokenIconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const TOKEN_ICONS: Partial<Record<Token, TokenIconComponent>> = {
  [TOKENS.eth]: TokenEthScalableIcon,
  [TOKENS.weth]: TokenWethScalableIcon,
  [TOKENS.wsteth]: TokenWstethScalableIcon,
  [TOKENS.steth]: TokenStethScalableIcon,
  [TOKENS.usdt]: TokenUsdtIcon,
  [TOKENS.usdc]: TokenUsdcIcon,
  [TOKENS.usde]: TokenUsdeIcon,
  [TOKENS.gg]: TokenGGIcon,
  [TOKENS.dvsteth]: TokenDvstethIcon,
  [TOKENS.streth]: TokenStrethIcon,
  [TOKENS.earneth]: TokenEarnEthIcon,
  [TOKENS.earnusd]: TokenEarnUsdIcon,
};

/** the Earn art of a token, null when it has none; the art scales to `props` */
export const getTokenIcon = (
  t: Token | TokenSymbol,
  props?: SVGProps<SVGSVGElement>,
) => {
  const token = t.toLowerCase();
  // own keys only: a symbol must not resolve to an Object.prototype member
  const Icon = Object.hasOwn(TOKEN_ICONS, token)
    ? TOKEN_ICONS[token as Token]
    : undefined;
  return Icon ? <Icon {...props} /> : null;
};
