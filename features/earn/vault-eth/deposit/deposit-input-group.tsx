import { useFormContext, useWatch } from 'react-hook-form';

import { BALANCE_PADDING, useAA, useDappStatus } from 'modules/web3';
import { useTokenMaxAmount } from 'shared/hooks/use-token-max-amount';
import { AmountCard } from 'shared/components/amount-card';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { getTokenDecimals } from 'utils/token-decimals';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKEN_SYMBOLS, TOKENS } from 'consts/tokens';
import { VaultTokenSelect } from 'features/earn/shared/vault-form-ui';

import { ETH_VAULT_DEPOSIT_TOKENS_FORM } from '../consts';
import { useETHDepositEthGasLimit } from './hooks/use-deposit-eth-gas-limit';
import { useEthVaultPreviewDeposit } from './hooks/use-preview-deposit';
import { useEthVaultDepositBalance } from './hooks/use-deposit-balance';
import { EthDepositTokenForm } from '../types';
import { asEthDepositToken } from '../utils';

import type { PropsWithChildren } from 'react';
import type { ETHDepositFormValues } from './form-context/types';

const trackTokenSelect = (value: string) => {
  const token = value.toLowerCase() as EthDepositTokenForm;
  switch (token) {
    case TOKENS.eth:
      trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnEthSelectTokenEth);
      break;
    case TOKENS.weth:
      trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnEthSelectTokenWeth);
      break;
    case TOKENS.wsteth:
      trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnEthSelectTokenWsteth);
      break;
    case TOKENS.steth:
      trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnEthSelectTokenSteth);
      break;
    default:
      break;
  }
};

const TOKEN_OPTIONS = ETH_VAULT_DEPOSIT_TOKENS_FORM.map(
  (token) => TOKEN_SYMBOLS[token],
);

/** the amount and token to deposit; `children` are the rows under the input */
export const EthVaultDepositInputGroup = ({ children }: PropsWithChildren) => {
  const { control } = useFormContext<ETHDepositFormValues>();
  const [amount, tokenSymbol] = useWatch({
    control,
    name: ['amount', 'token'],
  });
  const balance = useEthVaultDepositBalance(tokenSymbol);
  const { isWalletConnected } = useDappStatus();
  const { isAA, isLoading: isLoadingAA } = useAA();
  const token = asEthDepositToken(tokenSymbol);
  const { data: gasLimit, isLoading: isLoadingGasLimit } =
    useETHDepositEthGasLimit(token);
  const { data: preview, isLoading: isPreviewLoading } =
    useEthVaultPreviewDeposit({ amount, token });

  // for ETH:
  // - leaves out 0.01
  // - leaves out gas price for non-AA
  // - blocks out max button until those are resolved/loaded
  const paddedETHMaxAmount = useTokenMaxAmount({
    balance,
    gasLimit,
    padding: BALANCE_PADDING,
    isPadded: !isAA,
    isLoading: isLoadingAA || isLoadingGasLimit,
  });

  const maxAmount = token === TOKENS.eth ? paddedETHMaxAmount : balance;

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Deposit"
      symbol={tokenSymbol}
      decimals={getTokenDecimals(tokenSymbol)}
      maxAmount={isWalletConnected ? maxAmount : undefined}
      maxEvent={MATOMO_EARN_EVENTS_TYPES.earnEthDepositMax}
      // the preview has no price without a wallet
      amountInUsd={amount ? preview.usd : 0}
      isUsdLoading={!!amount && isPreviewLoading}
      inputTestId="deposit-input"
      tokenSelector={
        <VaultTokenSelect tokens={TOKEN_OPTIONS} onChange={trackTokenSelect} />
      }
    >
      {children}
    </AmountCard>
  );
};
