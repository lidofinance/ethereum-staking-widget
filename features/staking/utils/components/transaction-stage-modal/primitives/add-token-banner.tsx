import { Banner, Button, toast } from '@lidofinance/lido-app-ui';
import { useWatchAsset } from 'wagmi';
import styled from 'styled-components';

import { getTokenAddress } from 'config/networks/token-address';
import { useIsLedgerLive } from 'modules/web3';

import { tokenSymbol, type TokenOnChain } from '../../../token';
import { TokenChainIcon } from '../../token-chain-icon';

// the success footer centres its content; the banner spans it
const FullWidthBanner = styled(Banner)`
  align-self: stretch;
`;

// wallets report a declined or a known token with their own codes
const DECLINED_CODES = [4001, -32603];
const ALREADY_ADDED_CODE = -32602;

const errorCode = (error: unknown) =>
  error && typeof error === 'object' && 'code' in error
    ? error.code
    : undefined;

export type AddTokenBannerProps = TokenOnChain & {
  /** what the token tracks, e.g. "your deposit" */
  tracks: string;
};

/** offers to add a received token to the wallet; none in Ledger Live */
export const AddTokenBanner = ({
  token,
  chainId,
  tracks,
}: AddTokenBannerProps) => {
  const { mutateAsync: watchAsset, isPending } = useWatchAsset({
    mutation: { retry: false },
  });
  const isLedgerLive = useIsLedgerLive();
  const address = getTokenAddress(
    chainId,
    token as Parameters<typeof getTokenAddress>[1],
  );
  if (isLedgerLive || !address) return null;

  const symbol = tokenSymbol(token);
  const addToWallet = async () => {
    try {
      const isAdded = await watchAsset({
        type: 'ERC20',
        // every Lido token has 18 decimals
        options: { address, symbol, decimals: 18 },
      });
      toast(
        isAdded
          ? { title: `${symbol} was added to your wallet`, status: 'success' }
          : { title: `Your wallet declined to add ${symbol}` },
      );
    } catch (error) {
      const code = errorCode(error);
      if (code === ALREADY_ADDED_CODE) {
        toast({ title: `${symbol} is already in your wallet` });
      } else if (DECLINED_CODES.includes(code as number)) {
        toast({ title: `Your wallet declined to add ${symbol}` });
      } else {
        toast({
          title: 'Your wallet may not support adding tokens',
          status: 'error',
        });
      }
    }
  };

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
          onClick={() => void addToWallet()}
        >
          Add
        </Button>
      }
    />
  );
};
