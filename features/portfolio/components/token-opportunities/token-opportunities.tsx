import type { FC, SVGProps } from 'react';
import { Typography } from '@lidofinance/lido-app-ui';

import { useConfig } from 'config';
import { isRouteDisabled } from 'config/external-config/disabled-path';
import { getActiveLendDeployment } from 'modules/lend';
import {
  OpportunityEarnEthIcon,
  OpportunityEarnUsdIcon,
  OpportunityLendEthIcon,
  OpportunityLendUsdIcon,
  OpportunitySavingsIcon,
  OpportunityStakingIcon,
} from 'assets/portfolio';

import type { PortfolioRow } from '../../types';
import { useOpportunityRates } from '../../hooks';
import {
  formatOpportunityRate,
  getTokenOpportunities,
  isOpportunityMarketAvailable,
  type OpportunityIcon,
} from '../../utils';
import {
  Card,
  CardIcon,
  CardText,
  CardsGrid,
  CtaLocalLink,
  OpportunitiesSection,
} from './styles';

const OPPORTUNITY_ICONS: Record<
  OpportunityIcon,
  FC<SVGProps<SVGSVGElement>>
> = {
  staking: OpportunityStakingIcon,
  earnEth: OpportunityEarnEthIcon,
  earnUsd: OpportunityEarnUsdIcon,
  lendEth: OpportunityLendEthIcon,
  lendUsd: OpportunityLendUsdIcon,
  savings: OpportunitySavingsIcon,
};

type TokenOpportunitiesProps = {
  row: PortfolioRow;
};

// Lido products that accept the token; no section when there is none
export const TokenOpportunities: FC<TokenOpportunitiesProps> = ({ row }) => {
  const { externalConfig } = useConfig();
  const rates = useOpportunityRates();
  const lendMarketIds =
    getActiveLendDeployment()?.markets.map(({ id }) => id) ?? [];
  const opportunities = getTokenOpportunities(row.iconToken).filter(
    (opportunity) =>
      !isRouteDisabled(opportunity.href, externalConfig) &&
      isOpportunityMarketAvailable(opportunity, lendMarketIds),
  );
  if (opportunities.length === 0) return null;

  return (
    <OpportunitiesSection data-testid="portfolioDrawerOpportunities">
      <Typography as="h3" color="default" variant="bodyLarge" weight="semibold">
        Opportunities for {row.symbol}
      </Typography>
      <CardsGrid>
        {opportunities.map((opportunity) => {
          const rateText = formatOpportunityRate(opportunity, rates);
          const OpportunityIconSvg = OPPORTUNITY_ICONS[opportunity.icon];
          return (
            <Card
              key={`${opportunity.title}-${opportunity.href}`}
              data-testid="portfolioOpportunityCard"
            >
              <CardIcon aria-hidden>
                <OpportunityIconSvg />
              </CardIcon>
              <CardText>
                {rateText && (
                  <Typography
                    as="span"
                    variant="description"
                    weight="semibold"
                    color="success"
                  >
                    {rateText}
                  </Typography>
                )}
                <Typography
                  as="span"
                  variant="bodyLarge"
                  weight="semibold"
                  color="default"
                >
                  {opportunity.title}
                </Typography>
                <Typography as="span" variant="description" color="secondary">
                  {opportunity.description}
                </Typography>
              </CardText>
              <CtaLocalLink
                href={opportunity.href}
                aria-label={`${opportunity.ctaLabel}: ${opportunity.title}`}
              >
                {opportunity.ctaLabel}
              </CtaLocalLink>
            </Card>
          );
        })}
      </CardsGrid>
    </OpportunitiesSection>
  );
};
