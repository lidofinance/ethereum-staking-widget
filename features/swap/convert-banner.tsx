import { isAddress, isAddressEqual } from 'viem';
import { Typography } from '@lidofinance/lido-app-ui';

import { getTokenAddress } from 'config/networks/token-address';
import { isSupportedL1Chain } from 'consts/chains';
import { TOKENS } from 'consts/tokens';
import { useWrapPromo } from 'features/staking/promo';
import type { CowswapTokenPair } from 'modules/dexes/cowswap';
import { useDappStatus } from 'modules/web3';
import { StripLink } from 'shared/components/strip-link';
import { getTokenSymbol } from 'utils/get-token-symbol';

const CONVERTIBLE_TOKENS = [TOKENS.steth, TOKENS.wsteth] as const;

const findConvertibleToken = (chainId: number, address: string | undefined) =>
  address && isAddress(address, { strict: false })
    ? CONVERTIBLE_TOKENS.find((token) => {
        const tokenAddress = getTokenAddress(chainId, token);
        return !!tokenAddress && isAddressEqual(address, tokenAddress);
      })
    : undefined;

type ConvertOffer = { symbol: string; href: string };

/** stETH ↔ wstETH on Ethereum and its testnets: the wrap page converts them without a swap */
export const useConvertOffer = (
  pair: CowswapTokenPair | null,
): ConvertOffer | null => {
  const wrap = useWrapPromo();
  const { chainId: appChainId } = useDappStatus();
  const chainId = pair?.chainId;
  // a pair of the previous network stays until the remounted widget reports
  if (
    !wrap.isAvailable ||
    !chainId ||
    chainId !== appChainId ||
    !isSupportedL1Chain(chainId)
  ) {
    return null;
  }
  const tokenIn = findConvertibleToken(chainId, pair.sellToken);
  const tokenOut = findConvertibleToken(chainId, pair.buyToken);
  if (!tokenIn || !tokenOut || tokenIn === tokenOut) return null;
  return {
    symbol: getTokenSymbol(tokenIn),
    href: wrap.getHref(chainId, tokenIn),
  };
};

export const ConvertBanner = ({ symbol, href }: ConvertOffer) => (
  <StripLink href={href} variant="active" data-testid="swapConvertBanner">
    Convert {symbol} instead.{' '}
    <Typography variant="inherit" as="span" weight="regular">
      No swap fees or slippage
    </Typography>
  </StripLink>
);
