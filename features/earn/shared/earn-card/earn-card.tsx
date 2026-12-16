import { Card, Typography, type CardProps } from '@lidofinance/lido-app-ui';

import type { ComponentProps, ReactNode } from 'react';

export const EarnCard = (props: CardProps) => <Card radius="xl" {...props} />;

type EarnCardTitleProps = Omit<ComponentProps<typeof Typography>, 'variant'> & {
  children: ReactNode;
};

export const EarnCardTitle = ({ children, ...rest }: EarnCardTitleProps) => (
  <Typography as="h2" variant="bodyLarge" weight="semibold" {...rest}>
    {children}
  </Typography>
);
