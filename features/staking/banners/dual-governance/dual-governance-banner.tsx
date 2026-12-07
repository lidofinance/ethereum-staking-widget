import {
  IconArrowRight,
  MessageBox,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { BANNER_PENDING, defineBanner } from '../core';

import {
  DG_WARNING_TRIGGER_PERCENT,
  useDualGovernanceWarning,
  type DualGovernanceWarning,
} from './use-dual-governance-warning';

const DG_LINK = 'https://dg.lido.fi';

const TEXTS: Record<DualGovernanceWarning, string> = {
  warning: `Veto support has reached ${DG_WARNING_TRIGGER_PERCENT}% of the first threshold. Governance remains active but may become blocked.`,
  blocked:
    'Lido DAO governance is in a dynamic timelock. Staking may carry elevated risk. Check details before acting.',
};

type DualGovernanceViewProps = { warning: DualGovernanceWarning };

const DualGovernanceView = ({ warning }: DualGovernanceViewProps) => (
  <MessageBox
    variant={warning === 'blocked' ? 'error' : 'warning'}
    headline="Governance risk"
    dataTestId={{ root: 'dualGovernanceBanner' }}
  >
    <Stack gap={12} align="start">
      <span>{TEXTS[warning]}</span>
      <TextLink href={DG_LINK} icon={<IconArrowRight />}>
        View governance status
      </TextLink>
    </Stack>
  </MessageBox>
);

/** the Dual Governance warning while veto support is high or governance is blocked */
export const DualGovernanceBanner = defineBanner('DualGovernanceBanner', {
  // a manifest must not be able to hide it
  manifestSwitch: null,
  useDecision: () => {
    const { warning, isPending } = useDualGovernanceWarning();
    if (isPending) return BANNER_PENDING;
    return warning && { warning };
  },
  View: DualGovernanceView,
});
