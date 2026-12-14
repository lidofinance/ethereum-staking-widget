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

import type { SVGProps } from 'react';

/** the Earn art of a token, null when it has none; the art scales to `props` */
export const getTokenIcon = (
  t: Token | TokenSymbol,
  props?: SVGProps<SVGSVGElement>,
) => {
  const token = t.toLowerCase();
  switch (token) {
    case TOKENS.eth:
      return <TokenEthScalableIcon {...props} />;
    case TOKENS.weth:
      return <TokenWethScalableIcon {...props} />;
    case TOKENS.wsteth:
      return <TokenWstethScalableIcon {...props} />;
    case TOKENS.steth:
      return <TokenStethScalableIcon {...props} />;
    case TOKENS.usdt:
      return <TokenUsdtIcon {...props} />;
    case TOKENS.usdc:
      return <TokenUsdcIcon {...props} />;
    case TOKENS.usde:
      return <TokenUsdeIcon {...props} />;
    case TOKENS.gg:
      return <TokenGGIcon {...props} />;
    case TOKENS.dvsteth:
      return <TokenDvstethIcon {...props} />;
    case TOKENS.streth:
      return <TokenStrethIcon {...props} />;
    case TOKENS.earneth:
      return <TokenEarnEthIcon {...props} />;
    case TOKENS.earnusd:
      return <TokenEarnUsdIcon {...props} />;
    default:
      return null;
  }
};
