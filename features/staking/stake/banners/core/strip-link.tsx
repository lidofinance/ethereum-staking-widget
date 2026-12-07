import type { ReactNode } from 'react';
import styled from 'styled-components';
import { IconArrowRight } from '@lidofinance/lido-app-ui';

import { LocalLink } from 'shared/components/local-link';

const StripAnchor = styled(LocalLink)`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-20);
  padding: 14px var(--lido-app-ui-space-16);
  background-color: var(--lido-app-ui-color-tint-info);
  color: var(--lido-app-ui-color-text-info);
  font-family: var(--lido-app-ui-font-family);
  font-size: var(--lido-app-ui-font-size-label);
  font-weight: var(--lido-app-ui-font-weight-semibold);
  letter-spacing: var(--lido-app-ui-letter-spacing-label);
  line-height: var(--lido-app-ui-line-height-label);
  text-decoration: none;
`;

const Arrow = styled(IconArrowRight)`
  flex-shrink: 0;
  width: 20px;
  height: 20px;
`;

const StripText = styled.span`
  flex: 1;
  min-width: 0;
`;

type StripLinkProps = {
  href: string;
  onClick?: () => void;
  className?: string;
  'data-testid'?: string;
  children: ReactNode;
};

/** a one-line promo across its container, the whole row a link */
export const StripLink = ({ children, ...linkProps }: StripLinkProps) => (
  <StripAnchor {...linkProps}>
    <StripText>{children}</StripText>
    <Arrow aria-hidden />
  </StripAnchor>
);
