import { useRef, type KeyboardEvent } from 'react';
import {
  Button,
  InfoTooltip,
  Skeleton,
  Stack,
  TokenIcon,
} from '@lidofinance/lido-app-ui';

import { LendEthIcon } from 'assets/lend';
import { useLendVaultSymbol } from 'modules/lend';
import { FormatToken } from 'shared/formatters';
import { useAddToWallet } from 'shared/wallet';

import { LoanUsd } from '../components/loan-usd';
import { LEND_MARKET_CONTENT } from '../consts';
import { LendRate } from './lend-rate';

import { LEND_DATA_UNAVAILABLE } from '../utils/format';

import styles from './overview.module.css';

import type { LendMarketSnapshot, LendPositionSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

// the vault share token of every market
const VAULT_TOKEN_DECIMALS = 18;
const IMPORT_ICON_SIZE = 16;

export type PositionRowProps = {
  marketId: LendMarketId;
  snapshot: LendMarketSnapshot;
  position: LendPositionSnapshot;
};

type LenderProps = PositionRowProps & {
  /** opens the withdraw form; no button without it */
  onWithdraw?: () => void;
};

/** the account's deposit and what it earns */
export const Lender = ({
  marketId,
  snapshot,
  position,
  onWithdraw,
}: LenderProps) => {
  const { canAdd, addToWallet, isPending } = useAddToWallet();
  const { data: vaultSymbol, isLoading: isVaultSymbolLoading } =
    useLendVaultSymbol(marketId);
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const { market } = snapshot;
  const { loanSymbol, marketLoanSymbol } = LEND_MARKET_CONTENT[marketId];

  const handleAddToWallet = () => {
    if (!vaultSymbol || isPending) return;
    void addToWallet({
      type: 'ERC20',
      address: market.vault,
      symbol: vaultSymbol,
      decimals: VAULT_TOKEN_DECIMALS,
    });
  };

  // The tooltip is in a portal, outside the tab order of its anchor.
  const moveFocusIntoTooltip = (event: KeyboardEvent<HTMLElement>) => {
    const importButton = importButtonRef.current;
    if (event.key !== 'Tab' || !importButton) return;
    if (event.target === event.currentTarget && !event.shiftKey) {
      event.preventDefault();
      importButton.focus();
    } else if (event.target === importButton) {
      if (event.shiftKey) event.preventDefault();
      event.currentTarget.focus();
    }
  };

  return (
    <div className={styles.balanceRow}>
      <div className={styles.column}>
        <div className={styles.label}>
          Deposit, {marketLoanSymbol}
          <InfoTooltip
            aria-label="About your deposit token"
            tone="tertiary"
            position="right"
            width={289}
            onKeyDown={moveFocusIntoTooltip}
            content={
              <Stack gap={8}>
                {canAdd && vaultSymbol && (
                  <button
                    ref={importButtonRef}
                    type="button"
                    className={styles.importToken}
                    onClick={handleAddToWallet}
                    aria-busy={isPending}
                    aria-disabled={isPending}
                  >
                    {marketId === 'eth' ? (
                      <LendEthIcon
                        width={IMPORT_ICON_SIZE}
                        height={IMPORT_ICON_SIZE}
                        aria-hidden="true"
                      />
                    ) : (
                      <TokenIcon
                        token={loanSymbol}
                        width={IMPORT_ICON_SIZE}
                        height={IMPORT_ICON_SIZE}
                      />
                    )}
                    Add {vaultSymbol} to your wallet
                  </button>
                )}
                <span>
                  Your deposit is held in the market as {marketLoanSymbol}. In
                  return you get{' '}
                  {isVaultSymbolLoading ? (
                    <Skeleton width={110} aria-label="Loading token symbol" />
                  ) : (
                    (vaultSymbol ?? LEND_DATA_UNAVAILABLE)
                  )}
                  , a token for your share whose {marketLoanSymbol} value grows
                  over time.
                </span>
              </Stack>
            }
          />
        </div>
        <Stack direction="row" gap={16} align="center" justify="between" wrap>
          <div className={styles.amountRow}>
            <FormatToken
              fallback={LEND_DATA_UNAVAILABLE}
              amount={position.supplyAssets}
              decimals={market.loanDecimals}
            />
            <span className={styles.usdAmount}>
              <LoanUsd marketId={marketId} amount={position.supplyAssets} />
            </span>
          </div>
          {onWithdraw && (
            <Button
              size="small"
              variant="outline"
              onClick={onWithdraw}
              data-testid="lend-open-withdraw"
            >
              Withdraw
            </Button>
          )}
        </Stack>
      </div>
      <div className={styles.column}>
        <Stack
          direction={{ base: 'row', smDown: 'column' }}
          gap={{ base: 16, smDown: 12 }}
          align={{ base: 'center', smDown: 'start' }}
          justify="between"
          wrap
        >
          <Stack gap={4}>
            <div className={styles.label}>
              Rewards earned, {marketLoanSymbol}
            </div>
            {/* the rewards come from the indexer, which is not connected yet */}
            <div className={styles.amountRow}>
              {LEND_DATA_UNAVAILABLE}
              <span className={styles.usdAmount}>{LEND_DATA_UNAVAILABLE}</span>
            </div>
          </Stack>
          <LendRate snapshot={snapshot} />
        </Stack>
      </div>
    </div>
  );
};
