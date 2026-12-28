import { Button, IconArrowDown } from '@lidofinance/lido-app-ui';

import { useLendPosition } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { Collapse } from 'shared/motion';

import { LoadError } from '../components/load-status';
import { Borrower } from './borrower';
import { Lender } from './lender';

import styles from './overview.module.css';

import type { PropsWithChildren } from 'react';
import type { LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

/** the surface of the position under the hero */
export const PositionPanel = ({ children }: PropsWithChildren) => (
  <div className={styles.positionPanel}>{children}</div>
);

type PositionProps = {
  marketId: LendMarketId;
  snapshot: LendMarketSnapshot;
  /** opens the withdraw form of the lender */
  onWithdraw?: () => void;
  /** opens the collateral forms of the borrower */
  onManageCollateral?: () => void;
  /** opens the repay form of the borrower */
  onRepay?: () => void;
  /** turns the transactions table to the account's rows */
  onViewTransactions?: () => void;
};

/**
 * The connected account's deposit and loan. It opens when the position is
 * read and stays closed for an account without them.
 */
export const Position = ({
  marketId,
  snapshot,
  onWithdraw,
  onManageCollateral,
  onRepay,
  onViewTransactions,
}: PositionProps) => {
  const { isDappActive } = useDappStatus();
  const { data: position, error, refetch } = useLendPosition(marketId);

  const shownPosition = isDappActive ? position : undefined;
  const isLender =
    !!shownPosition &&
    (shownPosition.supplyAssets === undefined
      ? shownPosition.supplyShares > 0n
      : shownPosition.supplyAssets > 0n);
  const isBorrower =
    !!shownPosition &&
    (shownPosition.collateral > 0n || shownPosition.borrowShares > 0n);
  const hasLoadError = isDappActive && !position && !!error;

  return (
    <Collapse open={isLender || isBorrower || hasLoadError}>
      <PositionPanel>
        {hasLoadError && <LoadError onRetry={() => void refetch()} />}
        {shownPosition && isLender && (
          <Lender
            marketId={marketId}
            snapshot={snapshot}
            position={shownPosition}
            onWithdraw={onWithdraw}
          />
        )}
        {shownPosition && isBorrower && (
          <Borrower
            marketId={marketId}
            snapshot={snapshot}
            position={shownPosition}
            onManageCollateral={onManageCollateral}
            onRepay={onRepay}
          />
        )}
        {onViewTransactions && (isLender || isBorrower) && (
          <div className={styles.positionFooter}>
            <Button
              variant="ghost"
              size="small"
              iconRight={<IconArrowDown />}
              onClick={onViewTransactions}
              data-testid="lend-view-transactions"
            >
              View your transactions
            </Button>
          </div>
        )}
      </PositionPanel>
    </Collapse>
  );
};
