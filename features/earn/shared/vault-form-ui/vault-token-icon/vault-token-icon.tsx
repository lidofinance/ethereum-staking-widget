import { TokenIcon, isTokenIcon } from '@lidofinance/lido-app-ui';

import { ReactComponent as EthereumChainIcon } from 'assets/earn/allocation/chain/ethereum.svg';
import type { Token, TokenSymbol } from 'consts/tokens';
import { getTokenIcon } from 'utils/get-token-icon';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { IconBox } from './styles';

type VaultTokenIconProps = {
  token: Token | TokenSymbol;
  size?: 24 | 32;
};

export const VaultTokenIcon = ({ token, size = 24 }: VaultTokenIconProps) => {
  const symbol = getTokenSymbol(token);

  return (
    <IconBox $size={size} aria-hidden="true">
      {/* app-ui has art for the common tokens only */}
      {isTokenIcon(symbol) ? <TokenIcon token={symbol} /> : getTokenIcon(token)}
      <EthereumChainIcon />
    </IconBox>
  );
};
