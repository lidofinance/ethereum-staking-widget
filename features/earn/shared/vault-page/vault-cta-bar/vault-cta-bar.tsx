import { Button, CtaBar, Skeleton } from '@lidofinance/lido-app-ui';

import { FormatPercent } from 'shared/formatters/format-percent';

type VaultCtaBarProps = {
  title: string;
  apx?: number | null;
  isApxLoading?: boolean;
  onDepositClick: () => void;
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

// It brings the user back to the deposit form
export const VaultCtaBar = ({
  title,
  apx,
  isApxLoading,
  onDepositClick,
}: VaultCtaBarProps) => (
  <CtaBar
    title={title}
    detail={<BarApy apx={apx} isApxLoading={isApxLoading} />}
    action={
      <Button size="small" onClick={onDepositClick}>
        Deposit
      </Button>
    }
    dataTestId={{ root: 'vault-cta-bar' }}
  />
);
