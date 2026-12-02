import type { QueryClient, QueryKey } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import { toast } from '@lidofinance/lido-app-ui';
import type { Config } from 'wagmi';
import { getConnection } from 'wagmi/actions';

import { getErrorMessage } from 'utils/getErrorMessage';

/**
 * refreshed after any submit: an earlier step (approve, unwrap) may have landed
 */
const ACCOUNT_READS: readonly QueryKey[] = [['balance']];

type GuardedSubmitOptions = {
  name: string;
  chainId: number;
  wagmiConfig: Config;
  queryClient: QueryClient;
  alsoRefetch?: readonly QueryKey[];
};

type SubmitResult = { isSuccess: boolean };

/**
 * Requires the wallet on the flow's chain (the SDK follows the dapp chain),
 * toasts failures before the tx flow, refreshes account reads after.
 */
export const runGuardedSubmit = async <T extends SubmitResult>(
  options: GuardedSubmitOptions,
  send: () => Promise<T>,
): Promise<T | SubmitResult> => {
  const { name, chainId, wagmiConfig, queryClient, alsoRefetch = [] } = options;
  try {
    invariant(
      getConnection(wagmiConfig).chainId === chainId,
      'the wallet must be on the chain of the flow',
    );
    return await send();
  } catch (error) {
    // a failure before the tx flow: no modal to show it
    console.error(`[${name}] submit failed`, error);
    toast(
      { title: getErrorMessage(error), status: 'error' },
      { id: `${name}-submit` },
    );
    return { isSuccess: false };
  } finally {
    for (const queryKey of [...ACCOUNT_READS, ...alsoRefetch]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }
};
