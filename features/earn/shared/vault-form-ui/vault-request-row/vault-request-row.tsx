import type { ReactNode } from 'react';
import { InfoTooltip, Skeleton, Typography } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters/format-token';
import { getTokenDecimals } from 'utils/token-decimals';

import { RequestAction } from './request-action';
import { Row, RowText } from './styles';

export type VaultRequestStatus = 'depositing' | 'withdrawing' | 'ready';

const STATUS_TEXT: Record<VaultRequestStatus, string> = {
  depositing: 'depositing',
  withdrawing: 'withdrawing',
  ready: 'ready to claim',
};

type VaultRequestRowProps = {
  amount?: bigint;
  symbol: string;
  status: VaultRequestStatus;
  tooltip?: ReactNode;
  isLoading?: boolean;
  action?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
};

export const VaultRequestRow = ({
  amount,
  symbol,
  status,
  tooltip,
  isLoading,
  action,
}: VaultRequestRowProps) => (
  <Row data-testid="vault-request">
    <RowText>
      {isLoading ? (
        <Skeleton variant="text" width="12em" />
      ) : (
        <Typography as="span" variant="description" color="secondary">
          <FormatToken
            amount={amount}
            symbol={symbol}
            maxDecimalDigits={4}
            decimals={getTokenDecimals(symbol)}
          />{' '}
          {STATUS_TEXT[status]}
        </Typography>
      )}
      {tooltip && <InfoTooltip tone="tertiary" content={tooltip} />}
    </RowText>
    {action && (
      <RequestAction
        {...action}
        testId={`request-${action.label.toLowerCase()}`}
      />
    )}
  </Row>
);
