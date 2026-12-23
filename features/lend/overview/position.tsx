import { useLendPosition } from 'modules/lend';
import { useDappStatus } from 'modules/web3';

import { LoadError } from '../components/load-status';
import { Borrower } from './borrower';
import { Lender } from './lender';

import type { LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

type PositionProps = {
  marketId: LendMarketId;
  snapshot: LendMarketSnapshot;
  /** opens the withdraw form of the lender */
  onWithdraw?: () => void;
  /** opens the collateral forms of the borrower */
  onManageCollateral?: () => void;
};

/** the connected account's deposit and loan; nothing for an account without them */
export const Position = ({
  marketId,
  snapshot,
  onWithdraw,
  onManageCollateral,
}: PositionProps) => {
  const { isDappActive } = useDappStatus();
  const {
    data: position,
    error,
    isLoading,
    refetch,
  } = useLendPosition(marketId);

  if (!isDappActive || isLoading) return null;
  if (!position) {
    return error ? <LoadError onRetry={() => void refetch()} /> : null;
  }

  const isLender =
    position.supplyAssets === undefined
      ? position.supplyShares > 0n
      : position.supplyAssets > 0n;
  const isBorrower = position.collateral > 0n || position.borrowShares > 0n;
  if (!isLender && !isBorrower) return null;

  return (
    <>
      {isLender && (
        <Lender
          marketId={marketId}
          snapshot={snapshot}
          position={position}
          onWithdraw={onWithdraw}
        />
      )}
      {isBorrower && (
        <Borrower
          marketId={marketId}
          snapshot={snapshot}
          position={position}
          onManageCollateral={onManageCollateral}
        />
      )}
    </>
  );
};
