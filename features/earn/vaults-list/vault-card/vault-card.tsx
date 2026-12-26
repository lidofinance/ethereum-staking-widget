import {
  DataListRow,
  Hidden,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';
import { LocalLink } from 'shared/components/local-link';
import { FormatPercent } from 'shared/formatters/format-percent';
import { FormatLargeAmount } from 'shared/formatters/format-large-amount';
import { FormatToken } from 'shared/formatters/format-token';
import { EARN_PATH } from 'consts/urls';
import { EARN_VAULT_DEPOSIT_SLUG } from 'features/earn/consts';
import { getTokenDecimals } from 'utils/token-decimals';

import { shouldShowApxUpdateTooltip } from '../../shared/apy-update-tooltip-text';
import { GEO_LIMITED_CARD_TEXT } from '../../shared/geo-notice';
import { ProtectedBadge } from '../../shared/protected-badge';
import {
  CardRoot,
  CardOverlayLink,
  CardBody,
  CardContent,
  CardTitleText,
  Interactive,
  CardStats,
  CardStatItem,
  CardDataList,
  StatValueTrigger,
  CardActionSlot,
  CardCtaButton,
  CardGeoNotice,
  CardWarning,
  CardVisual,
  ICON_SIZE,
  ICON_SIZE_MOBILE,
} from './styles';

import type { ReactNode } from 'react';
import type { VaultVisualVariant } from '../../shared/vault-visual';

type VaultStats = {
  tvl?: number | null;
  apx?: number | null;
  apxLabel: string;
  isLoading?: boolean;
  apxHint?: ReactNode;
  apxUpdateTooltipText?: ReactNode;
  isApxStale?: boolean;
};

type VaultPosition = {
  sharesBalance?: bigint;
  sharesSymbol: string;
  baseAmount?: bigint;
  baseSymbol: string;
  isLoading?: boolean;
};

type VaultCardProps = {
  title: string;
  description?: string;
  urlSlug: string;
  stats: VaultStats;
  ctaLabel: string;
  position?: VaultPosition;
  variant?: VaultVisualVariant;
  illustration?: ReactNode;
  depositLinkCallback?: () => void;
  protectedBadgeTooltipText?: ReactNode;
  warning?: ReactNode;
  // swaps the CTA for the geo notice while the region is unchecked or locked
  isGeoGated?: boolean;
};

type StatKey = 'apx' | 'tvl' | 'position';

type StatEntry = {
  key: StatKey;
  label: string;
  info?: ReactNode;
  value: ReactNode;
  // set on the desktop value only; the mobile copy has no test id
  valueTestId?: string;
  isLoading?: boolean;
};

// the same test ids as the previous card
const STAT_TEST_IDS: Record<StatKey, { root: string; value: string }> = {
  apx: { root: 'apx', value: 'apx-value' },
  tvl: { root: 'tvl', value: 'tvl-amount' },
  position: { root: 'position', value: 'position-amount' },
};

export const VaultCard = ({
  title,
  description,
  urlSlug,
  stats,
  position,
  ctaLabel,
  variant = 'default',
  illustration,
  depositLinkCallback,
  protectedBadgeTooltipText,
  warning,
  isGeoGated = false,
}: VaultCardProps) => {
  const { isWalletConnected } = useDappStatus();
  const depositHref = `${EARN_PATH}/${urlSlug}/${EARN_VAULT_DEPOSIT_SLUG}`;

  const apxColor = stats.isApxStale ? 'secondary' : 'success';
  const apxText = <FormatPercent value={stats.apx} decimals="percent" />;
  const apxValue = shouldShowApxUpdateTooltip(stats) ? (
    <Tooltip content={stats.apxUpdateTooltipText} position="top-start">
      <StatValueTrigger tabIndex={0}>{apxText}</StatValueTrigger>
    </Tooltip>
  ) : (
    apxText
  );

  const statEntries: StatEntry[] = [
    {
      key: 'apx',
      label: stats.apxLabel,
      info: stats.apxHint,
      value: apxValue,
      isLoading: stats.isLoading,
    },
    {
      key: 'tvl',
      label: 'TVL',
      value: <FormatLargeAmount amount={stats.tvl} />,
      isLoading: stats.isLoading,
    },
  ];

  if (position && isWalletConnected) {
    statEntries.push({
      key: 'position',
      label: 'Your position',
      // one element: the tooltip lays out each child on its own line
      info: position.sharesBalance ? (
        <span>
          You hold{' '}
          <FormatToken
            trimEllipsis
            showAmountTip={false}
            amount={position.sharesBalance}
            symbol={position.sharesSymbol}
            decimals={getTokenDecimals(position.sharesSymbol)}
          />
          . Shown in {position.baseSymbol} at current conversion rates.
        </span>
      ) : undefined,
      value: (
        <FormatToken
          trimEllipsis
          symbol={position.baseSymbol}
          decimals={getTokenDecimals(position.baseSymbol)}
          // a zero position shows a dash, not "0 ETH"
          amount={position.sharesBalance ? position.baseAmount : undefined}
          fallback="—"
        />
      ),
      valueTestId: `${position.sharesSymbol}-position-amount`,
      isLoading: position.isLoading,
    });
  }

  const cta = (
    <CardActionSlot data-testid="vault-button">
      <CardCtaButton
        href={depositHref}
        onClick={depositLinkCallback}
        size="big"
        variant="primary"
      >
        {ctaLabel}
      </CardCtaButton>
    </CardActionSlot>
  );

  return (
    <CardRoot padding={0} gap={0} clip data-testid={`${urlSlug}-vault-card`}>
      <CardOverlayLink
        as={LocalLink}
        href={depositHref}
        onClick={depositLinkCallback}
        data-testid="open-vault-btn"
        aria-label={title}
      />
      <CardBody
        direction={{ base: 'row', smDown: 'column-reverse' }}
        gap={{ base: 32, smDown: 0 }}
      >
        <CardContent gap={{ base: 32, smDown: 24 }} grow>
          <Stack gap={8}>
            <Stack
              direction="row"
              align="center"
              rowGap={8}
              columnGap={{ base: 20, smDown: 12 }}
              wrap
            >
              <CardTitleText data-testid="vaultTitle">{title}</CardTitleText>
              {protectedBadgeTooltipText && (
                <Interactive>
                  <ProtectedBadge tooltip={protectedBadgeTooltipText} />
                </Interactive>
              )}
            </Stack>
            <Typography variant="body" data-testid="vault-description">
              {description}
            </Typography>
          </Stack>

          <Hidden below="sm" as="div">
            <CardStats direction="row" rowGap={16} columnGap={32} wrap>
              {statEntries.map(
                ({ key, label, info, value, valueTestId, isLoading }) => (
                  <CardStatItem
                    key={key}
                    align="left"
                    size="small"
                    label={label}
                    info={info}
                    aria-busy={isLoading || undefined}
                    dataTestId={STAT_TEST_IDS[key]}
                    // the skeleton sits in the value line, so the block keeps its height
                    value={
                      <Typography
                        as="div"
                        variant="h3"
                        weight={key === 'apx' ? 'bold' : 'medium'}
                        color={key === 'apx' ? apxColor : 'default'}
                        data-testid={isLoading ? undefined : valueTestId}
                      >
                        {isLoading ? (
                          <Skeleton variant="text" width="4em" />
                        ) : (
                          value
                        )}
                      </Typography>
                    }
                  />
                ),
              )}
            </CardStats>
          </Hidden>

          <Hidden above="sm" as="div">
            <CardDataList flush>
              {statEntries.map(({ key, label, info, value, isLoading }) => (
                <DataListRow
                  key={key}
                  label={label}
                  info={info}
                  value={
                    isLoading ? (
                      <Skeleton variant="text" width="4em" />
                    ) : (
                      <Typography
                        as="span"
                        variant="body"
                        weight="semibold"
                        color={key === 'apx' ? apxColor : 'default'}
                      >
                        {value}
                      </Typography>
                    )
                  }
                />
              ))}
            </CardDataList>
          </Hidden>

          {warning && <CardWarning>{warning}</CardWarning>}
          {isGeoGated ? (
            <CardGeoNotice limitedText={GEO_LIMITED_CARD_TEXT} fallback={cta} />
          ) : (
            cta
          )}
        </CardContent>

        {illustration && (
          <CardVisual
            variant={variant}
            iconSize={ICON_SIZE}
            iconSizeMobile={ICON_SIZE_MOBILE}
          >
            {illustration}
          </CardVisual>
        )}
      </CardBody>
    </CardRoot>
  );
};
