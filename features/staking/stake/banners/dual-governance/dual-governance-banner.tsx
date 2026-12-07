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

const WARNING_TEXT = `Veto support has reached ${DG_WARNING_TRIGGER_PERCENT}% of the first threshold. Governance remains active but may become blocked.`;

// the link goes under the text, as drawn
const DualGovernanceView = (warning: DualGovernanceWarning) => (
  <MessageBox
    variant={warning.state === 'blocked' ? 'error' : 'warning'}
    headline="Governance risk"
    dataTestId={{ root: 'dualGovernanceBanner' }}
  >
    <Stack gap={12} align="start">
      <span>
        {warning.state === 'blocked'
          ? `Governance is in a dynamic timelock: ${warning.vetoSupportPercent}% of stETH supply opposes the DAO. Staking may carry elevated risk. Check details before acting.`
          : WARNING_TEXT}
      </span>
      <TextLink href={DG_LINK} icon={<IconArrowRight />}>
        View governance status
      </TextLink>
    </Stack>
  </MessageBox>
);

/** the Dual Governance warning while veto support is high; always on */
export const DualGovernanceBanner = defineBanner('DualGovernanceBanner', {
  useDecision: () => {
    const { warning, isPending } = useDualGovernanceWarning();
    if (isPending) return BANNER_PENDING;
    return warning;
  },
  View: DualGovernanceView,
});
