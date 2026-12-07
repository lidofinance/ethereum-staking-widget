import { useQuery } from '@tanstack/react-query';

import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import { useLidoSDK } from 'modules/web3';
import { overrideWithQAMockNumber, overrideWithQAMockString } from 'utils/qa';

/** veto support, in % of the first seal threshold, from which it warns */
export const DG_WARNING_TRIGGER_PERCENT = 33;

/** `blocked`: the dynamic timelock is on, with the stETH share against the DAO */
export type DualGovernanceWarning =
  { state: 'warning' } | { state: 'blocked'; vetoSupportPercent: number };

type DualGovernanceWarningStatus = {
  warning: DualGovernanceWarning | null;
  isPending: boolean;
};

/** No remote switch, so a manifest cannot hide the warning. QA mocks stay */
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

  const warning: DualGovernanceWarning | null =
    state === 'Warning'
      ? { state: 'warning' }
      : // a blocked state without a share says nothing to act on
        state === 'Blocked' && vetoSupportPercent > 0
        ? { state: 'blocked', vetoSupportPercent }
        : null;

  return { warning, isPending };
};
