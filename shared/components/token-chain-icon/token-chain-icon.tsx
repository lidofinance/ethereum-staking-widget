import {
  Arbitrum,
  Base,
  Ethereum,
  isTokenIcon,
  Linea,
  Optimism,
  TokenIcon,
  Unichain,
} from '@lidofinance/lido-app-ui';

import { DAPP_CHAIN_TYPE, getChainTypeByChainId } from 'modules/web3';
import { getTokenIcon } from 'utils/get-token-icon';

import { ChainBadge, IconBox } from './styles';

import type { ComponentPropsWithoutRef, FC, SVGProps } from 'react';
import type { TokenSymbol } from 'consts/tokens';

const CHAIN_ICONS: Record<DAPP_CHAIN_TYPE, FC<SVGProps<SVGSVGElement>>> = {
  [DAPP_CHAIN_TYPE.Ethereum]: Ethereum,
  [DAPP_CHAIN_TYPE.Optimism]: Optimism,
  [DAPP_CHAIN_TYPE.Unichain]: Unichain,
  [DAPP_CHAIN_TYPE.Base]: Base,
  [DAPP_CHAIN_TYPE.Arbitrum]: Arbitrum,
  [DAPP_CHAIN_TYPE.Linea]: Linea,
};

type ChainIconProps = SVGProps<SVGSVGElement> & {
  chainId: number;
};

/** Network glyph of `chainId`; nothing for an unknown chain */
export const ChainIcon = ({ chainId, ...props }: ChainIconProps) => {
  const chainType = getChainTypeByChainId(chainId);
  const Icon = chainType ? CHAIN_ICONS[chainType] : null;
  return Icon ? <Icon aria-hidden {...props} /> : null;
};

type TokenChainIconProps = ComponentPropsWithoutRef<'span'> & {
  token: string;
  chainId: number;
  /** px, 32 by default */
  size?: number;
};

export const TokenChainIcon = ({
  token,
  chainId,
  size = 32,
  ...props
}: TokenChainIconProps) => {
  const hasChainIcon = !!getChainTypeByChainId(chainId);

  return (
    <IconBox aria-hidden $size={size} {...props}>
      {isTokenIcon(token) ? (
        <TokenIcon token={token} width="100%" height="100%" />
      ) : (
        // app-ui has art for the common tokens only
        getTokenIcon(token as TokenSymbol, { width: '100%', height: '100%' })
      )}
      {hasChainIcon && (
        <ChainBadge>
          <ChainIcon chainId={chainId} width="100%" height="100%" />
        </ChainBadge>
      )}
    </IconBox>
  );
};
