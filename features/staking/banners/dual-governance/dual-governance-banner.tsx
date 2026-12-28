import {
  IconArrowRight,
  MessageBox,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { BANNER_PENDING, defineBanner } from 'shared/banners';

import {
  DG_WARNING_TRIGGER_PERCENT,
  useDualGovernanceWarning,
  type DualGovernanceWarning,
} from './use-dual-governance-warning';

const DG_LINK = 'https://dg.lido.fi';

const WARNING_HEADLINES: Record<DualGovernanceWarning['state'], string> = {
  warning: 'Dual Governance activity',
  blocked: 'Dual Governance: Dynamic Timelock active',
};

type DualGovernanceViewProps = { warning: DualGovernanceWarning };

const WarningText = ({ warning }: DualGovernanceViewProps) =>
  warning.state === 'warning' ? (
    <>
      Dual Governance is at{' '}
      <b>{DG_WARNING_TRIGGER_PERCENT}% of the Veto Signalling threshold.</b> No
      impact to staking. Check the Dual Governance page for status overview.
    </>
  ) : (
    <>
      Lido DAO governance is now in a dynamic timelock.{' '}
      {warning.vetoSupportPercent > 0 &&
        `${warning.vetoSupportPercent}% of stETH supply opposes the DAO — the staking may carry elevated risk. `}
      Check details on Dual Governance page.
    </>
  );

const DualGovernanceView = ({ warning }: DualGovernanceViewProps) => (
  <MessageBox
    variant={warning.state === 'blocked' ? 'error' : 'warning'}
    headline={WARNING_HEADLINES[warning.state]}
    dataTestId={{ root: 'dualGovernanceBanner' }}
  >
    <Stack gap={12} align="start">
      <span>
        <WarningText warning={warning} />
      </span>
      <TextLink href={DG_LINK} icon={<IconArrowRight />}>
        Dual Governance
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
    return warning ? { warning } : null;
  },
  View: DualGovernanceView,
});
