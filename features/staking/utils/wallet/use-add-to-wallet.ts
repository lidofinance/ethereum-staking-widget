import { toast } from '@lidofinance/lido-app-ui';
import type { Address } from 'viem';
import { useWatchAsset } from 'wagmi';

import { useIsLedgerLive, useIsSafeWallet } from 'modules/web3';

/** what a wallet is asked to track (EIP-747) */
export type WalletAsset =
  | { type: 'ERC20'; address: Address; symbol: string; decimals: number }
  | { type: 'ERC721'; address: Address; tokenId: bigint };

// wallets report a declined or a known asset with their own codes
const DECLINED_CODES = [4001, -32603];
const ALREADY_ADDED_CODE = -32602;

const errorCode = (error: unknown) =>
  error && typeof error === 'object' && 'code' in error
    ? error.code
    : undefined;

// viem types ERC20 only; wallets that take NFTs read the same request
const toWatchAssetParams = (asset: WalletAsset) =>
  (asset.type === 'ERC20'
    ? {
        type: 'ERC20',
        options: {
          address: asset.address,
          symbol: asset.symbol,
          decimals: asset.decimals,
        },
      }
    : {
        type: 'ERC721',
        options: { address: asset.address, tokenId: asset.tokenId.toString() },
      }) as Parameters<ReturnType<typeof useWatchAsset>['mutateAsync']>[0];

/**
 * Asks the wallet to track an asset and tells the outcome in a toast. Off in
 * Ledger Live and Safe, which have no such prompt
 */
export const useAddToWallet = () => {
  const { mutateAsync: watchAsset, isPending } = useWatchAsset({
    mutation: { retry: false },
  });
  const isLedgerLive = useIsLedgerLive();
  const isSafe = useIsSafeWallet();

  /** `name`: how the toast calls it mid-sentence, e.g. "stETH", "the withdrawal NFT" */
  const addToWallet = async (asset: WalletAsset, name: string) => {
    try {
      const isAdded = await watchAsset(toWatchAssetParams(asset));
      toast(
        isAdded
          ? { title: `Added ${name} to your wallet`, status: 'success' }
          : { title: `Your wallet declined to add ${name}` },
      );
    } catch (error) {
      const code = errorCode(error);
      if (code === ALREADY_ADDED_CODE) {
        toast({ title: `Your wallet already has ${name}` });
      } else if (DECLINED_CODES.includes(code as number)) {
        toast({ title: `Your wallet declined to add ${name}` });
      } else {
        toast({
          title: `Your wallet may not support adding ${name}`,
          status: 'error',
        });
      }
    }
  };

  return { canAdd: !isLedgerLive && !isSafe, isPending, addToWallet };
};
