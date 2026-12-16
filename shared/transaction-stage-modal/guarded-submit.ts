import invariant from 'tiny-invariant';
import { toast } from '@lidofinance/lido-app-ui';
import { getConnection } from 'wagmi/actions';

import { invalidateBalanceReads } from 'modules/query';
import { getErrorMessage } from 'utils/getErrorMessage';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { Config } from 'wagmi';
import type { MATOMO_EVENT_TYPE } from 'consts/matomo';
import type { ModalDispatchers } from './types';

type GuardedSubmitOptions = {
  name: string;
  chainId: number;
  wagmiConfig: Config;
  queryClient: QueryClient;
  /** the modal the run's stages show in */
  startRun: ModalDispatchers['startTransactionRun'];
  /**
   * Matomo events of the run, with its chain and `token` as dimensions. An
   * action with one event passes only the one it tracks
   */
  analytics: {
    start?: MATOMO_EVENT_TYPE;
    finish?: MATOMO_EVENT_TYPE;
    token?: string;
    /** the finish event's value, e.g. the amount */
    finishValue?: number;
  };
  alsoRefetch?: readonly QueryKey[];
};

type SubmitResult = { isSuccess: boolean };

/**
 * One tx run: its modal stages and its start / finish events belong to it. Requires the wallet on the
 * flow's chain (the SDK follows the dapp chain), toasts failures before the
 * tx flow, refreshes account reads after.
 */
export const runGuardedSubmit = async <T extends SubmitResult>(
  options: GuardedSubmitOptions,
  send: () => Promise<T>,
): Promise<T | SubmitResult> => {
  const {
    name,
    chainId,
    wagmiConfig,
    queryClient,
    startRun,
    analytics,
    alsoRefetch = [],
  } = options;
  const tracked = { chainId, token: analytics.token };
  const endRun = startRun();
  if (analytics.start) trackMatomoEvent(analytics.start, tracked);
  try {
    invariant(
      getConnection(wagmiConfig).chainId === chainId,
      'the wallet must be on the chain of the flow',
    );
    const result = await send();
    if (result.isSuccess && analytics.finish) {
      trackMatomoEvent(analytics.finish, {
        ...tracked,
        value: analytics.finishValue,
      });
    }
    return result;
  } catch (error) {
    // a failure before the tx flow: no modal to show it
    console.error(`[${name}] submit failed`, error);
    toast(
      { title: getErrorMessage(error), status: 'error' },
      { id: `${name}-submit` },
    );
    return { isSuccess: false };
  } finally {
    endRun();
    // an earlier step (approve, unwrap) may have landed even if this failed
    void invalidateBalanceReads(queryClient);
    for (const queryKey of alsoRefetch) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }
};
