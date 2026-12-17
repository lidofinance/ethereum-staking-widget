import { useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT, publicQueryOptions } from 'modules/query';
import { QA_KEYS } from 'consts/qa-keys';
import { useLidoSDK } from 'modules/web3';
import { overrideWithQAMockNumber, overrideWithQAMockString } from 'utils/qa';
import { stakingKeys } from 'features/staking/query-keys';

/** veto support, in % of the first seal threshold, from which it warns */
export const DG_WARNING_TRIGGER_PERCENT = 33;

/**
 * `blocked`: veto signalling, its deactivation or a rage quit;
 * `vetoSupportPercent` is 0 in a rage quit (a fresh escrow)
 */
export type DualGovernanceWarning =
  { state: 'warning' } | { state: 'blocked'; vetoSupportPercent: number };

type DualGovernanceWarningStatus = {
  warning: DualGovernanceWarning | null;
  isPending: boolean;
};

const toWarning = (
  state: string,
  vetoSupportPercent: number,
): DualGovernanceWarning | null => {
  if (state === 'Warning') return { state: 'warning' };
  if (state === 'Blocked') return { state: 'blocked', vetoSupportPercent };
  return null;
};

export const useDualGovernanceWarning = (): DualGovernanceWarningStatus => {
  const { chainId, dualGovernance } = useLidoSDK();

  const { data, isPending } = useQuery(
    publicQueryOptions({
      queryKey: stakingKeys.banners.dualGovernance({
        chainId,
        triggerPercent: DG_WARNING_TRIGGER_PERCENT,
      }),
      queryFn: () =>
        dualGovernance.getGovernanceWarningStatus({
          triggerPercent: DG_WARNING_TRIGGER_PERCENT,
        }),
      // a remount after a poll's span reads anew, not only the running poll
      strategy: {
        ...STRATEGY_CONSTANT,
        staleTime: STRATEGY_CONSTANT.refetchInterval,
      },
    }),
  );

  const state = overrideWithQAMockString(
    data?.state ?? 'Unknown',
    QA_KEYS.dgState,
  );
  const vetoSupportPercent = overrideWithQAMockNumber(
    data?.currentVetoSupportPercent ?? 0,
    QA_KEYS.dgVetoSupportPercent,
  );

  return { warning: toWarning(state, vetoSupportPercent), isPending };
};
