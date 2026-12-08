import { Button, CtaBar, Skeleton } from '@lidofinance/lido-app-ui';

import { FormatPercent } from 'shared/formatters/format-percent';

import {
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
} from '../../../consts';
import type { VaultAction } from '../vault-side-panel/types';

const ACTION_LABELS: Record<VaultAction, string> = {
  [EARN_VAULT_DEPOSIT_SLUG]: 'Deposit',
  [EARN_VAULT_WITHDRAW_SLUG]: 'Withdraw',
};

type VaultCtaBarProps = {
  title: string;
  apx?: number | null;
  isApxLoading?: boolean;
  // the form that the side panel shows now
  action: VaultAction;
  onActionClick: () => void;
};

type BarApyProps = Pick<VaultCtaBarProps, 'apx' | 'isApxLoading'>;

// No update tooltip here, unlike VaultApxValue: the bar is too small for it.
const BarApy = ({ apx, isApxLoading }: BarApyProps) =>
  isApxLoading ? (
    <Skeleton variant="text" width="5em" />
  ) : (
    <>
      <FormatPercent value={apx} decimals="percent" /> APY
    </>
  );

// It brings the user back to the form in the side panel
export const VaultCtaBar = ({
  title,
  apx,
  isApxLoading,
  action,
  onActionClick,
}: VaultCtaBarProps) => (
  <CtaBar
    title={title}
    detail={<BarApy apx={apx} isApxLoading={isApxLoading} />}
    action={
      <Button size="small" onClick={onActionClick}>
        {ACTION_LABELS[action]}
      </Button>
    }
    dataTestId={{ root: 'vault-cta-bar' }}
  />
);
