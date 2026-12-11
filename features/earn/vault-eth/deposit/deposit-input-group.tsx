import { useWatch } from 'react-hook-form';

import { BALANCE_PADDING, useAA, useDappStatus } from 'modules/web3';
import { useTokenMaxAmount } from 'shared/hooks/use-token-max-amount';
import { FormatPrice } from 'shared/formatters/format-price';
import { FormatToken } from 'shared/formatters/format-token';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { getTokenDecimals } from 'utils/token-decimals';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKEN_SYMBOLS, TOKENS } from 'consts/tokens';
import {
  VaultAmountInput,
  VaultTokenSelect,
} from 'features/earn/shared/vault-form-ui';

import { ETH_VAULT_DEPOSIT_TOKENS_FORM } from '../consts';
import { ETHDepositFormValues } from './form-context/types';
import { useETHDepositEthGasLimit } from './hooks/use-deposit-eth-gas-limit';
import { useEthVaultPreviewDeposit } from './hooks/use-preview-deposit';
import { useEthVaultDepositBalance } from './hooks/use-deposit-balance';
import { EthDepositTokenForm } from '../types';
import { asEthDepositToken } from '../utils';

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

export const EthVaultDepositInputGroup = () => {
  const amount = useWatch<ETHDepositFormValues, 'amount'>({ name: 'amount' });
  const tokenSymbol = useWatch<ETHDepositFormValues, 'token'>({
    name: 'token',
  });
  const maxAmount = useEthVaultDepositBalance(tokenSymbol);
  const { isWalletConnected } = useDappStatus();
  const { isAA, isLoading: isLoadingAA } = useAA();
  const token = asEthDepositToken(tokenSymbol);
  const { data: gasLimit, isLoading: isLoadingGasLimit } =
    useETHDepositEthGasLimit(token);
  const { data: preview } = useEthVaultPreviewDeposit({ amount, token });

  // for ETH:
  // - leaves out 0.01
  // - leaves out gas price for non-AA
  // - blocks out max button until those are resolved/loaded
  const paddedETHMaxAmount = useTokenMaxAmount({
    balance: maxAmount,
    gasLimit,
    padding: BALANCE_PADDING,
    isPadded: !isAA,
    isLoading: isLoadingAA || isLoadingGasLimit,
  });

  const maxTokenAmount = token === TOKENS.eth ? paddedETHMaxAmount : maxAmount;

  return (
    <VaultAmountInput
      label="Deposit"
      decimals={getTokenDecimals(tokenSymbol)}
      maxAmount={maxTokenAmount}
      testId="deposit-input"
      tokenSelector={
        <VaultTokenSelect tokens={TOKEN_OPTIONS} onChange={trackTokenSelect} />
      }
      secondaryValue={
        // the preview has no price without a wallet
        <FormatPrice amount={amount ? preview.usd : 0} fallback="-" />
      }
      balance={
        isWalletConnected ? (
          <FormatToken
            trimEllipsis
            amount={maxAmount}
            symbol={tokenSymbol}
            decimals={getTokenDecimals(tokenSymbol)}
          />
        ) : undefined
      }
      onMaxClick={() => {
        trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnEthDepositMax);
      }}
    />
  );
};
