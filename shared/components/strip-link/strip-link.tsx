import type { ReactNode } from 'react';
import styled from 'styled-components';
import { Body, IconArrowRight } from '@lidofinance/lido-app-ui';

import { LocalLink } from 'shared/components/local-link';

type StripVariant = 'info' | 'active';

const StripAnchor = styled(LocalLink)<{ $variant: StripVariant }>`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-20);
  padding: 14px var(--lido-app-ui-space-16);
  background-color: ${({ $variant }) =>
    `var(--lido-app-ui-color-tint-${$variant})`};
  color: ${({ $variant }) => `var(--lido-app-ui-color-text-${$variant})`};
  text-decoration: none;
`;

const StripText = styled(Body)`
  flex: 1;
  min-width: 0;
`;

const Arrow = styled(IconArrowRight)`
  flex-shrink: 0;
`;

type StripLinkProps = {
  href: string;
  variant?: StripVariant;
  onClick?: () => void;
  className?: string;
  'data-testid'?: string;
  children: ReactNode;
};

/** a one-line promo across its container, the whole row a link; the text is semibold */
export const StripLink = ({
  children,
  variant = 'info',
  ...linkProps
}: StripLinkProps) => (
  <StripAnchor $variant={variant} {...linkProps}>
    <StripText forwardedAs="span" weight="semibold">
      {children}
    </StripText>
    <Arrow width={20} height={20} aria-hidden />
  </StripAnchor>
);
