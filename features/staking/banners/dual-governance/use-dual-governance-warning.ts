import { useQuery } from '@tanstack/react-query';

import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { useLidoSDK } from 'modules/web3';
import { overrideWithQAMockString } from 'utils/qa';

/** veto support, in % of the first seal threshold, from which it warns */
export const DG_WARNING_TRIGGER_PERCENT = 33;

/** `blocked`: veto signalling, its deactivation or a rage quit */
export type DualGovernanceWarning = 'warning' | 'blocked';

type DualGovernanceWarningStatus = {
  warning: DualGovernanceWarning | null;
  isPending: boolean;
};

const toWarning = (state: string): DualGovernanceWarning | null => {
  if (state === 'Warning') return 'warning';
  if (state === 'Blocked') return 'blocked';
  return null;
};

export const useDualGovernanceWarning = (): DualGovernanceWarningStatus => {
  const { chainId, dualGovernance } = useLidoSDK();

  const { data, isPending } = useQuery({
    queryKey: ['dual-governance-warning', chainId, DG_WARNING_TRIGGER_PERCENT],
    queryFn: () =>
      dualGovernance.getGovernanceWarningStatus({
        triggerPercent: DG_WARNING_TRIGGER_PERCENT,
      }),
    ...STRATEGY_LAZY,
  });

  const state = overrideWithQAMockString(
    data?.state ?? 'Unknown',
    'mock-qa-helpers-dg-state',
  );

  return { warning: toWarning(state), isPending };
};
