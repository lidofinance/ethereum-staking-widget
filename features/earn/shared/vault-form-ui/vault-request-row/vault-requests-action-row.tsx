import type { ReactNode } from 'react';
import { Typography } from '@lidofinance/lido-app-ui';

import { RequestAction } from './request-action';
import { Row, RowText } from './styles';

type VaultRequestsActionRowProps = {
  text: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
};

// e.g. "3 requests ready to claim · Claim all"
export const VaultRequestsActionRow = ({
  text,
  label,
  onClick,
  disabled,
}: VaultRequestsActionRowProps) => (
  <Row>
    <RowText>
      <Typography as="span" variant="description" color="secondary">
        {text}
      </Typography>
    </RowText>
    <RequestAction
      label={label}
      onClick={onClick}
      disabled={disabled}
      testId="request-claim-all"
    />
  </Row>
);
