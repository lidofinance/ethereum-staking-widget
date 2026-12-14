import { useMemo } from 'react';
import { useController, useFormState, useWatch } from 'react-hook-form';
import styled from 'styled-components';
import {
  DataListRow,
  type SelectOption,
  TokenSelector,
} from '@lidofinance/lido-app-ui';

import { CHAINS } from 'consts/chains';
import { TOKENS, TOKEN_SYMBOLS } from 'consts/tokens';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { getContractAddress } from 'config/networks/contract-address';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { TokenChainIcon } from 'shared/components/token-chain-icon';
import { useVaultAmountError } from 'features/earn/shared/vault-form-ui';

import { USD_VAULT_WITHDRAW_TOKENS } from '../consts';
import { USD_ASYNC_REDEEM_QUEUE_CONTRACT_NAMES } from '../contracts';
import { asUsdWithdrawToken } from '../utils';
import type { UsdWithdrawToken, UsdWithdrawTokenSymbol } from '../types';
import type { UsdVaultWithdrawFormValues } from './form-context/types';
import { useUsdVaultPreviewWithdraw } from './hooks/use-preview-withdraw';
import { getWillReceiveOptionLabel } from './utils';

// the trigger fills its container, so the box keeps it at content width
const SelectBox = styled.span`
  display: inline-flex;
  flex: 0 1 auto;
  min-width: 0;
`;

const MATOMO_EVENTS: Record<UsdWithdrawToken, MATOMO_EARN_EVENTS_TYPES> = {
  [TOKENS.usdc]: MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalSelectTokenUsdc,
  [TOKENS.usdt]: MATOMO_EARN_EVENTS_TYPES.earnUsdWithdrawalSelectTokenUsdt,
};

// A payout token with no configured redeem queue is not offered.
const getAvailableTokens = () =>
  USD_VAULT_WITHDRAW_TOKENS.filter((token) =>
    Boolean(
      getContractAddress(
        CHAINS.Mainnet,
        USD_ASYNC_REDEEM_QUEUE_CONTRACT_NAMES[token],
      ),
    ),
  );

export const UsdVaultWithdrawWillReceive = () => {
  const availableTokens = useMemo(getAvailableTokens, []);

  const { field } = useController<UsdVaultWithdrawFormValues, 'token'>({
    name: 'token',
  });
  const { disabled, isSubmitting } = useFormState();
  const amountError = useVaultAmountError();
  const amount = useWatch<UsdVaultWithdrawFormValues, 'amount'>({
    name: 'amount',
  });

  const usdcPreview = useUsdVaultPreviewWithdraw({
    shares: amount,
    token: TOKENS.usdc,
  });
  const usdtPreview = useUsdVaultPreviewWithdraw({
    shares: amount,
    token: TOKENS.usdt,
  });

  const assetsByToken: Record<UsdWithdrawToken, bigint | undefined> = {
    [TOKENS.usdc]: usdcPreview.isLoading ? undefined : usdcPreview.data.assets,
    [TOKENS.usdt]: usdtPreview.isLoading ? undefined : usdtPreview.data.assets,
  };

  const options: SelectOption[] = availableTokens.map((token) => {
    const symbol = TOKEN_SYMBOLS[token];
    return {
      value: symbol,
      label: getWillReceiveOptionLabel({
        // an invalid amount has no estimate
        assets: amount && !amountError ? assetsByToken[token] : undefined,
        symbol,
      }),
      textValue: symbol,
      icon: (
        <TokenChainIcon token={symbol} chainId={CHAINS.Mainnet} size={24} />
      ),
      dataTestId: { root: symbol },
    };
  });

  return (
    <DataListRow
      label="Receive"
      info={`The estimated ${field.value} amount may change with the vault share price.`}
      dataTestId={{ root: 'will-receive' }}
      value={
        <SelectBox>
          <TokenSelector
            ref={field.ref}
            size="small"
            value={field.value}
            options={options}
            // one payout queue leaves nothing to choose
            single={options.length < 2}
            disabled={disabled || isSubmitting}
            listLabel="Receive token"
            dataTestId={{ trigger: 'will-receive-token-select' }}
            onChange={(value) => {
              // Only the payout token changes — the entered earnUSD amount is kept.
              field.onChange(value);
              trackMatomoEvent(
                MATOMO_EVENTS[
                  asUsdWithdrawToken(value as UsdWithdrawTokenSymbol)
                ],
              );
            }}
          />
        </SelectBox>
      }
    />
  );
};
