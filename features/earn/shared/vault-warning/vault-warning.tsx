import styled, { css } from 'styled-components';

import { MOBILE_MEDIA } from 'styles/constants';

import WarningIconSrc from 'assets/icons/attention-triangle.svg';
import InfoIconSrc from 'assets/icons/info-warning.svg';

type VaultWarningVariantProps = {
  variant?: 'warning' | 'info';
};

type VaultWarningStyleProps = VaultWarningVariantProps & {
  $centered?: boolean;
};

type VaultWarningProps = VaultWarningVariantProps & {
  // replaces the variant's default icon, e.g. with a spinner
  icon?: React.ReactNode;
  // centers the icon + text group instead of stretching the text to full width
  centered?: boolean;
};

export const WarningIcon = styled.img.attrs({
  src: WarningIconSrc,
  alt: 'warning',
})`
  display: block;
  width: 24px;
  height: 24px;
`;

export const InfoWarningIcon = styled.img.attrs({
  src: InfoIconSrc,
  alt: 'info',
})`
  display: block;
  width: 14px;
  height: 14px;
  margin: 5px;
`;

const WarningContainer = styled.div<VaultWarningStyleProps>`
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: ${({ $centered }) => ($centered ? 'center' : 'flex-start')};
  gap: var(--lido-app-ui-space-8);
  padding: var(--lido-app-ui-space-16);

  border-radius: 10px;
  background-color: #fdf3e5;

  ${({ variant }) =>
    variant === 'info' &&
    css`
      background-color: var(--lido-app-ui-color-background-secondary);
    `}

  ${MOBILE_MEDIA} {
    padding: var(--lido-app-ui-space-12);
  }
`;

const WarningContent = styled.div<VaultWarningStyleProps>`
  flex: ${({ $centered }) => ($centered ? '0 1 auto' : 1)};

  font-size: 12px;
  font-weight: 700;
  line-height: 20px;

  color: var(--lido-app-ui-color-text-warning);
  ${({ variant }) =>
    variant === 'info' &&
    css`
      font-weight: 400;
      color: var(--lido-app-ui-color-text-secondary);
    `}
`;

export const VaultWarning = ({
  children,
  variant = 'warning',
  icon,
  centered,
}: React.PropsWithChildren<VaultWarningProps>) => {
  return (
    <WarningContainer
      variant={variant}
      $centered={centered}
      data-testid="vault-warning"
    >
      {icon ?? (variant === 'warning' ? <WarningIcon /> : <InfoWarningIcon />)}
      <WarningContent variant={variant} $centered={centered}>
        {children}
      </WarningContent>
    </WarningContainer>
  );
};
