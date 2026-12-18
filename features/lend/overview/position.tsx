import { isAddressEqual } from 'viem';

import { useDappStatus } from 'modules/web3';

import { LoadError, StaleNotice } from '../load-status';
import { Borrower } from './borrower';
import { Lender } from './lender';
import type { PositionProps } from './types';

export const Position = ({ id, snapshot, position, price }: PositionProps) => {
  const {
    address,
    isWalletConnected,
    isWalletResolving,
    isDappActive,
    walletChainId,
  } = useDappStatus();
  const { data, refetch } = position;
  if (
    !isWalletConnected ||
    !isDappActive ||
    !address ||
    walletChainId !== snapshot.chainId ||
    isWalletResolving ||
    position.isLoading
  )
    return null;
  if (!data || !isAddressEqual(data.account, address))
    return <LoadError retry={() => void refetch()} />;
  const lender =
    data.supplyAssets === undefined
      ? data.supplyShares > 0n
      : data.supplyAssets > 0n;
  const borrower = data.collateral > 0n || data.borrowShares > 0n;
  if (!lender && !borrower) return null;
  const balances = { id, snapshot, data, price };
  return (
    <>
      {position.isStale && <StaleNotice retry={() => void refetch()} />}
      {lender && <Lender {...balances} />}
      {borrower && <Borrower {...balances} />}
    </>
  );
};
