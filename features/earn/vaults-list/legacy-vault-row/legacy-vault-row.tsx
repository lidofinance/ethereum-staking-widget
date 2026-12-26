import {
  IconArrowRight,
  IconButton,
  Skeleton,
  Stack,
  Tag,
  Tooltip,
  Typography,
} from '@lidofinance/lido-app-ui';

import { LocalLink } from 'shared/components/local-link';
import { EARN_PATH } from 'consts/urls';
import {
  EARN_VAULT_WITHDRAW_SLUG,
  LEGACY_VAULT_UPGRADING_TOOLTIP,
} from 'features/earn/consts';
import { FormatLargeAmount } from 'shared/formatters/format-large-amount';

import {
  RowRoot,
  RowOverlayLink,
  RowIcon,
  RowInteractive,
  RowTagTrigger,
} from './styles';

import type { ComponentType, SVGProps } from 'react';

type LegacyVaultRowProps = {
  title: string;
  description?: string;
  urlSlug: string;
  tvl?: number | null;
  isLoading?: boolean;
  illustration?: ComponentType<SVGProps<SVGSVGElement>>;
  linkCallback?: () => void;
  // false when EarnETH does not accept the vault token any more
  isUpgradable?: boolean;
};

export const LegacyVaultRow = ({
  title,
  description,
  urlSlug,
  tvl,
  isLoading,
  illustration: Illustration,
  linkCallback,
  isUpgradable = true,
}: LegacyVaultRowProps) => {
  // legacy vaults are closed for deposits
  const href = `${EARN_PATH}/${urlSlug}/${EARN_VAULT_WITHDRAW_SLUG}`;

  return (
    <RowRoot
      direction="row"
      align={{ base: 'center', smDown: 'start' }}
      gap={{ base: 52, smDown: 12 }}
      data-testid={`${urlSlug}-vault-card`}
    >
      <RowOverlayLink
        as={LocalLink}
        href={href}
        onClick={linkCallback}
        data-testid="open-vault-btn"
        aria-label={title}
      />
      <Stack
        direction="row"
        align={{ base: 'center', smDown: 'start' }}
        gap={{ base: 24, smDown: 12 }}
        grow
      >
        {Illustration && (
          <RowIcon aria-hidden="true">
            <Illustration width="100%" height="100%" />
          </RowIcon>
        )}
        <Stack gap={8} grow>
          <Stack gap={4}>
            <Stack direction="row" align="center" gap={8} wrap>
              <Typography
                variant="bodyLarge"
                weight="semibold"
                data-testid="vaultTitle"
              >
                {title}
              </Typography>
              {isUpgradable && (
                <Tooltip content={LEGACY_VAULT_UPGRADING_TOOLTIP} width={300}>
                  <RowTagTrigger tabIndex={0}>
                    <Tag data-testid="upgrading-badge">Upgrading</Tag>
                  </RowTagTrigger>
                </Tooltip>
              )}
            </Stack>
            {description && (
              <Typography
                variant="description"
                color="secondary"
                data-testid="vault-description"
              >
                {description}
              </Typography>
            )}
          </Stack>
          <Stack direction="row" align="center" gap={4} data-testid="tvl">
            <Typography as="span" variant="bodyLarge" color="secondary">
              TVL
            </Typography>
            <Typography
              as="span"
              variant="bodyLarge"
              weight="semibold"
              data-testid="tvl-amount"
            >
              {isLoading ? (
                <Skeleton variant="text" width="4em" />
              ) : (
                <FormatLargeAmount amount={tvl} />
              )}
            </Typography>
          </Stack>
        </Stack>
      </Stack>
      <RowInteractive data-testid="vault-button">
        <IconButton
          href={href}
          onClick={linkCallback}
          variant="outline"
          icon={<IconArrowRight />}
          aria-label={`Open ${title}`}
          tabIndex={-1}
        />
      </RowInteractive>
    </RowRoot>
  );
};
