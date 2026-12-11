import type { ReactNode } from 'react';
import { InfoTooltip, Typography } from '@lidofinance/lido-app-ui';

import { Row, RowLabel } from './styles';

type VaultFormSummaryRowProps = {
  label: ReactNode;
  tooltip?: ReactNode;
  children: ReactNode;
  testId?: string;
};

export const VaultFormSummaryRow = ({
  label,
  tooltip,
  children,
  testId,
}: VaultFormSummaryRowProps) => (
  <Row data-testid={testId}>
    <RowLabel>
      <Typography as="span" variant="body" color="secondary">
        {label}
      </Typography>
      {tooltip && <InfoTooltip tone="secondary" content={tooltip} />}
    </RowLabel>
    {typeof children === 'string' ? (
      <Typography as="span" variant="body" color="secondary">
        {children}
      </Typography>
    ) : (
      children
    )}
  </Row>
);
