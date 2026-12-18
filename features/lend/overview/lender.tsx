import { useRef } from 'react';
import {
  InfoTooltip,
  Skeleton,
  Stack,
  TokenIcon,
} from '@lidofinance/lido-app-ui';

import { LendEthIcon } from 'assets/lend';
import { useAddToWallet } from 'shared/wallet';

import { Amount, marketTokens, usd } from '../display';
import { LendRate } from './lend-rate';
import {
  AmountRow,
  BalanceRow,
  Column,
  ImportToken,
  Label,
} from './position.styles';
import type { BalanceProps } from './types';
import { useVaultSymbol } from './use-vault-symbol';

export const Lender = ({ data, snapshot, id, price }: BalanceProps) => {
  const { canAdd, addToWallet, isPending } = useAddToWallet();
  const { data: symbol, isLoading } = useVaultSymbol(snapshot);
  const { market } = snapshot;
  const { wrappedLoan: loan } = marketTokens(id);
  const handleAdd = () => {
    if (!canAdd || !symbol || isPending) return;
    void addToWallet({
      type: 'ERC20',
      address: market.vault,
      symbol,
      decimals: 18,
    });
  };
  const canImport = canAdd && !!symbol;
  const importButton = useRef<HTMLButtonElement>(null);
  return (
    <BalanceRow>
      <Column>
        <Label>
          Deposit, {loan}
          <InfoTooltip
            aria-label="About your deposit token"
            tone="tertiary"
            position="right"
            width={289}
            onKeyDown={(event) => {
              if (event.key !== 'Tab' || !importButton.current) return;
              // The portal sits outside the anchor's native tab order.
              if (event.target === event.currentTarget && !event.shiftKey) {
                event.preventDefault();
                importButton.current.focus();
              } else if (event.target === importButton.current) {
                if (event.shiftKey) event.preventDefault();
                event.currentTarget.focus();
              }
            }}
            content={
              <Stack gap={8}>
                {canImport && (
                  <ImportToken
                    ref={importButton}
                    type="button"
                    onClick={handleAdd}
                    aria-busy={isPending}
                    aria-disabled={isPending}
                  >
                    {id === 'eth' ? (
                      <LendEthIcon width={16} height={16} aria-hidden="true" />
                    ) : (
                      <TokenIcon
                        token={marketTokens(id).loan}
                        width={16}
                        height={16}
                      />
                    )}
                    Add {symbol} to your wallet
                  </ImportToken>
                )}
                <span>
                  Your deposit is held in the market as {loan}. In return you
                  get{' '}
                  {isLoading ? (
                    <Skeleton width={110} aria-label="Loading token symbol" />
                  ) : (
                    (symbol ?? '—')
                  )}
                  , a token for your share whose {loan} value grows over time.
                </span>
              </Stack>
            }
          />
        </Label>
        <AmountRow>
          <Amount
            value={data.supplyAssets}
            decimals={market.loanDecimals}
            symbol={loan}
          />
          <small>{usd(data.supplyAssets, market.loanDecimals, price)}</small>
        </AmountRow>
      </Column>
      <Column>
        <Stack
          direction={{ base: 'row', smDown: 'column' }}
          gap={{ base: 16, smDown: 12 }}
          align={{ base: 'center', smDown: 'start' }}
          justify="between"
          wrap
        >
          <Stack gap={4}>
            <Label>Rewards earned, {loan}</Label>
            <AmountRow>
              —<small>—</small>
            </AmountRow>
          </Stack>
          <LendRate snapshot={snapshot} label="Lend APY" />
        </Stack>
      </Column>
    </BalanceRow>
  );
};
