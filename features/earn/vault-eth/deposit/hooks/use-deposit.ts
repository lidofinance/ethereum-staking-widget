import { useCallback, useMemo } from 'react';
import invariant from 'tiny-invariant';

import {
  getVaultRefetchScope,
  useDeposit,
  type VaultQuote,
} from 'modules/mellow-meta-vaults';
import { useMainnetOnlyWagmi } from 'modules/web3';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { TOKENS } from 'consts/tokens';
import { ETH_VAULT_QUERY_SCOPE } from 'features/earn/consts';

import {
  getCollectorContract,
  getSyncDepositQueueWritableContract,
} from '../../contracts';
import { ETH_VAULT_TOKEN_SYMBOL } from '../../consts';
import { useEthVaultDepositSteth } from './use-deposit-steth';

import type { EthDepositToken } from '../../types';

type UseEthVaultDepositArgs = {
  onRetry?: () => void;
  // The quote the form displays for the selected token and its refetch: the
  // deposit is held to it. Required, so a caller states it: undefined only
  // where no quote is displayed
  shownQuote: VaultQuote | undefined;
  refetchQuote: (() => unknown) | undefined;
};

type EthVaultDepositArgs = {
  amount: bigint;
  token: EthDepositToken;
  referral: string | null;
};

export const useEthVaultDeposit = ({
  onRetry,
  shownQuote,
  refetchQuote,
}: UseEthVaultDepositArgs) => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const collector = useMemo(
    () => getCollectorContract(publicClientMainnet),
    [publicClientMainnet],
  );

  const { deposit: depositNormal } = useDeposit<EthDepositToken>({
    // every ETH vault token deposits through its sync queue
    syncDepositQueueGetter: getSyncDepositQueueWritableContract,
    collector,
    shownQuote,
    refetchQuote,
    willReceiveToken: ETH_VAULT_TOKEN_SYMBOL,
    onRetry,
    matomoEventStart: MATOMO_EARN_EVENTS_TYPES.earnEthDepositingStart,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnEthDepositingFinish,
    refetchScope: getVaultRefetchScope(ETH_VAULT_QUERY_SCOPE),
  });

  const { deposit: depositSteth } = useEthVaultDepositSteth({
    collector,
    shownQuote,
    refetchQuote,
    onRetry,
  });

  const deposit = useCallback(
    async ({ amount, token, referral }: EthVaultDepositArgs) => {
      if (token === TOKENS.steth) {
        return depositSteth({ amount, referral });
      }
      return depositNormal({ amount, token, referral });
    },
    [depositNormal, depositSteth],
  );

  return { deposit };
};
