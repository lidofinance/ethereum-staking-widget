import { CloseButton, Stack, Typography } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { MOBILE_MEDIA } from 'styles/constants';

import { EarnCard } from '../earn-card';

import type { ReactNode } from 'react';

const Row = styled(Stack)`
  width: 100%;
  padding: var(--lido-app-ui-space-16) var(--lido-app-ui-space-20)
    var(--lido-app-ui-space-16) var(--lido-app-ui-space-32);

  ${MOBILE_MEDIA} {
    padding: var(--lido-app-ui-space-20);
  }
`;

const Illustration = styled.span`
  display: flex;
  flex: none;
`;

// The title line is 28px and the icon is 24px: keep the icon on the first line.
const TitleIcon = styled.span`
  display: flex;
  flex: none;
  margin-top: 2px;
`;

type EarnNotificationProps = {
  title?: ReactNode;
  titleIcon?: ReactNode;
  illustration?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  'data-testid'?: string;
};

// The "Notification" block of the Earn design: lido-app-ui has no component with an illustration slot.
export const EarnNotification = ({
  title,
  titleIcon,
  illustration,
  children,
  onClose,
  'data-testid': dataTestId,
}: EarnNotificationProps) => (
  <EarnCard padding={0} gap={0} data-testid={dataTestId}>
    <Row direction="row" align="start" gap={20}>
      <Stack direction="row" align="center" gap={20} grow>
        {illustration && (
          <Illustration aria-hidden="true">{illustration}</Illustration>
        )}
        <Stack grow>
          {(title || titleIcon) && (
            <Stack direction="row" align="start" gap={8}>
              {titleIcon && (
                <TitleIcon aria-hidden="true">{titleIcon}</TitleIcon>
              )}
              {title && (
                <Typography as="h2" variant="bodyLarge" weight="semibold">
                  {title}
                </Typography>
              )}
            </Stack>
          )}
          <Typography as="div" variant="description" color="secondary">
            {children}
          </Typography>
        </Stack>
      </Stack>
      <CloseButton onClick={onClose} />
    </Row>
  </EarnCard>
);
