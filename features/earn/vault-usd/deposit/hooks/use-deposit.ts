import { useMemo } from 'react';
import invariant from 'tiny-invariant';

import {
  getVaultRefetchScope,
  useDeposit,
  type VaultQuote,
} from 'modules/mellow-meta-vaults';
import { useMainnetOnlyWagmi } from 'modules/web3';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS } from 'consts/tokens';
import { earnKeys } from 'features/earn/query-keys';

import {
  getAsyncDepositQueueWritableContract,
  getCollectorContract,
  getSyncDepositQueueWritableContract,
} from '../../contracts';
import { USD_VAULT_TOKEN_SYMBOL } from '../../consts';

import type { UsdDepositToken } from '../../types';

type SyncDepositQueueGetterArgs = Parameters<
  typeof getSyncDepositQueueWritableContract
>[0];

// USDe has no sync queue: its deposits always go to the async one
const getSyncDepositQueue = (args: SyncDepositQueueGetterArgs) =>
  args.token === TOKENS.usde
    ? undefined
    : getSyncDepositQueueWritableContract(args);

type UseUsdVaultDepositArgs = {
  onRetry?: () => void;
  // the quote the form displays and its refetch: the deposit is held to it
  shownQuote: VaultQuote | undefined;
  refetchQuote: (() => unknown) | undefined;
};

export const useUsdVaultDeposit = ({
  onRetry,
  shownQuote,
  refetchQuote,
}: UseUsdVaultDepositArgs) => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  invariant(publicClientMainnet, 'Public client is not available');

  const collector = useMemo(
    () => getCollectorContract(publicClientMainnet),
    [publicClientMainnet],
  );

  return useDeposit<UsdDepositToken>({
    syncDepositQueueGetter: getSyncDepositQueue,
    // for USDe only: USDC and USDT have a sync queue
    asyncDepositQueueGetter: getAsyncDepositQueueWritableContract,
    collector,
    shownQuote,
    refetchQuote,
    willReceiveToken: USD_VAULT_TOKEN_SYMBOL,
    onRetry,
    matomoEventStart: MATOMO_EARN_EVENTS_TYPES.earnUsdDepositingStart,
    matomoEventSuccess: MATOMO_EARN_EVENTS_TYPES.earnUsdDepositingFinish,
    refetchScope: getVaultRefetchScope(earnKeys.usdVault.all),
  });
};
