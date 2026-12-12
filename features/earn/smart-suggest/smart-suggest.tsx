import { FC, Fragment } from 'react';
import type { Address } from 'viem';
import {
  Button,
  Description,
  Divider,
  InfoTooltip,
  LinkProvider,
  TextLink,
  TokenIcon,
  Typography,
  isTokenIcon,
} from '@lidofinance/lido-app-ui';

import { IconSparkles } from 'assets/earn';
import { useConfig } from 'config/use-config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useDappStatus } from 'modules/web3';
import { FormatPercent, FormatPrice, FormatToken } from 'shared/formatters';
import { getTokenIcon } from 'utils/get-token-icon';

import { useEarnGeoGate } from '../shared/hooks/use-earn-geo-gate';
import { SMART_SUGGEST_APY_HINT, SMART_SUGGEST_DEPOSIT_PATHS } from './consts';
import { DepositLink } from './deposit-link';
import { useSmartSuggestData } from './hooks/use-smart-suggest-data';
import { useSmartSuggestOpen } from './hooks/use-smart-suggest-open';
import type { SmartSuggestRow } from './utils/calculate-suggestions';
import {
  Body,
  Collapse,
  CollapseInner,
  CollapsedTotal,
  Content,
  GradientAmount,
  Header,
  HintSlot,
  Metrics,
  Row,
  Rows,
  SmartSuggestCard,
  Title,
  ToggleSlot,
  TokenCell,
  TotalRow,
} from './styles';

type SmartSuggestRowItemProps = {
  row: SmartSuggestRow;
};

const SmartSuggestRowItem: FC<SmartSuggestRowItemProps> = ({ row }) => {
  const symbol = TOKEN_SYMBOLS[row.token];

  return (
    <Row data-testid={`smart-suggest-row-${row.token}`}>
      <TokenCell>
        {/* app-ui has art for the common tokens only */}
        {isTokenIcon(symbol) ? (
          <TokenIcon token={symbol} aria-hidden />
        ) : (
          getTokenIcon(row.token)
        )}
        <Typography as="span" variant="body" weight="semibold">
          <FormatToken
            amount={row.balance}
            decimals={row.decimals}
            symbol={symbol}
            tooltipPlacement="bottomLeft"
          />
        </Typography>
      </TokenCell>
      <Metrics>
        <Typography as="span" variant="inherit" color="success">
          <FormatPercent value={row.apy} decimals="percent" /> APY
        </Typography>
        <Typography as="span" variant="inherit" color="default">
          <FormatToken
            amount={row.yearlyYield}
            decimals={row.yieldDecimals}
            symbol={TOKEN_SYMBOLS[row.yieldToken]}
            tooltipPlacement="bottomLeft"
          />{' '}
          / yr
        </Typography>
      </Metrics>
      <Button
        variant="outline"
        size="small"
        href={`${SMART_SUGGEST_DEPOSIT_PATHS[row.vault]}?token=${row.token}`}
        dataTestId={{ root: 'smart-suggest-deposit' }}
      >
        Deposit
      </Button>
    </Row>
  );
};

type SmartSuggestViewProps = {
  rows: SmartSuggestRow[];
  totalUsd: number;
  isOpen: boolean;
  onToggle: () => void;
};

export const SmartSuggestView: FC<SmartSuggestViewProps> = ({
  rows,
  totalUsd,
  isOpen,
  onToggle,
}) => {
  const total = <FormatPrice amount={totalUsd} maximumFractionDigits={0} />;

  return (
    <LinkProvider component={DepositLink}>
      <SmartSuggestCard
        padding={0}
        gap={0}
        align="stretch"
        dataTestId={{ root: 'smart-suggest' }}
      >
        <Body $isOpen={isOpen}>
          <Header>
            <Title>
              <IconSparkles aria-hidden />
              <Typography as="h3" variant="bodyLarge" weight="semibold">
                Your potential yield
              </Typography>
            </Title>
            {!isOpen && (
              <CollapsedTotal>
                <GradientAmount
                  forwardedAs="span"
                  variant="body"
                  weight="semibold"
                >
                  {total}
                </GradientAmount>
                <Description as="span" color="secondary">
                  / year
                </Description>
              </CollapsedTotal>
            )}
            <ToggleSlot>
              <TextLink
                variant={isOpen ? 'secondary' : 'primary'}
                size="body"
                aria-expanded={isOpen}
                onClick={onToggle}
                dataTestId={{ root: 'smart-suggest-toggle' }}
              >
                {isOpen ? 'Hide' : 'Show'}
              </TextLink>
            </ToggleSlot>
          </Header>
          <Collapse $isOpen={isOpen}>
            <CollapseInner>
              <Content>
                <TotalRow>
                  <GradientAmount
                    forwardedAs="span"
                    variant="h3"
                    weight="medium"
                    data-testid="smart-suggest-total"
                  >
                    {total}
                  </GradientAmount>
                  <Typography as="span" variant="body" color="secondary">
                    / year
                  </Typography>
                  <HintSlot>
                    <InfoTooltip
                      tone="secondary"
                      position="bottom-start"
                      width={320}
                      content={SMART_SUGGEST_APY_HINT}
                    />
                  </HintSlot>
                </TotalRow>
                <Divider />
                <Rows>
                  {rows.map((row, index) => (
                    <Fragment key={row.token}>
                      {index > 0 && <Divider />}
                      <SmartSuggestRowItem row={row} />
                    </Fragment>
                  ))}
                </Rows>
              </Content>
            </CollapseInner>
          </Collapse>
        </Body>
      </SmartSuggestCard>
    </LinkProvider>
  );
};

type SmartSuggestContentProps = {
  address: Address;
};

const SmartSuggestContent: FC<SmartSuggestContentProps> = ({ address }) => {
  const { isReady, rows, totalUsd } = useSmartSuggestData();
  const [isOpen, setIsOpen] = useSmartSuggestOpen(address);

  // Show nothing while loading. The block fades in when the data is ready.
  if (!isReady || rows.length === 0) return null;

  return (
    <SmartSuggestView
      rows={rows}
      totalUsd={totalUsd}
      isOpen={isOpen}
      onToggle={() => setIsOpen(!isOpen)}
    />
  );
};

export const SmartSuggest: FC = () => {
  const { featureFlags } = useConfig().externalConfig;
  const { isDappActive, address } = useDappStatus();
  const { isDepositGeoAvailable } = useEarnGeoGate();

  if (
    featureFlags.earnSmartSuggestEnabled !== true ||
    !isDappActive ||
    !address ||
    !isDepositGeoAvailable
  ) {
    return null;
  }

  return <SmartSuggestContent address={address} />;
};
