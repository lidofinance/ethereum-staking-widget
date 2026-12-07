import { useQuery } from '@tanstack/react-query';

import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { useLidoSDK } from 'modules/web3';
import { overrideWithQAMockNumber, overrideWithQAMockString } from 'utils/qa';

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
  const vetoSupportPercent = overrideWithQAMockNumber(
    data?.currentVetoSupportPercent ?? 0,
    'mock-qa-helpers-dg-current-veto-support-percent',
  );

  return { warning: toWarning(state, vetoSupportPercent), isPending };
};
