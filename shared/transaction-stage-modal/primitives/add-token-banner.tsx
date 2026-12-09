import { Banner, Button } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { getTokenAddress } from 'config/networks/token-address';
import { useAddToWallet } from 'shared/wallet';
import { TokenChainIcon } from 'shared/components/token-chain-icon';
import { getTokenSymbol } from 'utils/get-token-symbol';

import type { TokenOnChain } from 'utils/token-on-chain';

// the success footer centres its content; the banner spans it
const FullWidthBanner = styled(Banner)`
  align-self: stretch;
`;

export type AddTokenBannerProps = TokenOnChain & {
  /** what the token tracks, e.g. "your deposit" */
  tracks: string;
};

/** offers to add a received token to the wallet; none in Ledger Live and Safe */
export const AddTokenBanner = ({
  token,
  chainId,
  tracks,
}: AddTokenBannerProps) => {
  const { canAdd, isPending, addToWallet } = useAddToWallet();
  const address = getTokenAddress(
    chainId,
    token as Parameters<typeof getTokenAddress>[1],
  );
  if (!canAdd || !address) return null;

  const symbol = getTokenSymbol(token);
  return (
    <FullWidthBanner
      icon={<TokenChainIcon token={symbol} chainId={chainId} />}
      title={`Add ${symbol} to your wallet`}
      description={`to track ${tracks}`}
      action={
        <Button
          size="small"
          variant="outline"
          data-testid="txSuccessAddToken"
          loading={isPending}
          onClick={() =>
            void addToWallet(
              // every Lido token has 18 decimals
              { type: 'ERC20', address, symbol, decimals: 18 },
            )
          }
        >
          Add
        </Button>
      }
    />
  );
};
