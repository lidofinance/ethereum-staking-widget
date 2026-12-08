import { useCallback, useEffect, useRef, type ReactNode } from 'react';

import { useInpageNavigation } from 'providers/inpage-navigation';

import { EarnInfoBanner } from '../earn-info-banner';
import { LossProtectionBanner } from '../loss-protection-banner';
import { EarnDisclaimers } from '../disclaimers';
import { VaultChartErrorBoundary, VaultPerformance } from '../vault-chart';
import { MetavaultAllocation } from '../metavault-allocation';
import type { VaultVisualVariant } from '../vault-visual';

import { VaultHero } from './vault-hero';
import {
  VaultInfoCard,
  type VaultInfoLink,
  type VaultInfoRow,
} from './vault-info-card';
import { VaultRiskDisclosure } from './vault-risk-disclosure';
import { VaultCtaBar } from './vault-cta-bar';
import { VaultFaq } from './vault-faq';
import type { VaultAction } from './vault-side-panel/types';
import type { VaultApx, VaultChartMatomo, VaultName, VaultTvl } from './types';
import {
  CardsStack,
  MainColumn,
  PageColumns,
  PageRoot,
  SideColumn,
} from './styles';

// in-page anchors of the cards that replaced the old tabs
const SECTION_IDS = {
  performance: 'performance',
  strategy: 'strategy',
} as const;

const SECTION_ID_SET = new Set<string>(Object.values(SECTION_IDS));

type VaultPageProps = {
  vaultName: VaultName;
  variant: VaultVisualVariant;
  title: string;
  description: string;
  illustration: ReactNode;
  protectedBadgeTooltip?: ReactNode;
  apx: VaultApx;
  tvl: VaultTvl;
  // the form that sidePanel shows
  action: VaultAction;
  sidePanel: ReactNode;
  strategyInfo: { rows: VaultInfoRow[]; links: VaultInfoLink[] };
  riskDisclosure: ReactNode;
  allocationTooltip?: ReactNode;
  faqContent: ReactNode;
  chartMatomo?: VaultChartMatomo;
};

export const VaultPage = ({
  vaultName,
  variant,
  title,
  description,
  illustration,
  protectedBadgeTooltip,
  apx,
  tvl,
  action,
  sidePanel,
  strategyInfo,
  riskDisclosure,
  allocationTooltip,
  faqContent,
  chartMatomo,
}: VaultPageProps) => {
  const { hashNav } = useInpageNavigation();
  const sideRef = useRef<HTMLDivElement>(null);

  // links to the old tabs ('#performance', '#strategy') now scroll to the cards
  useEffect(() => {
    if (!hashNav || !SECTION_ID_SET.has(hashNav)) return;
    document.getElementById(hashNav)?.scrollIntoView({ behavior: 'smooth' });
  }, [hashNav]);

  const scrollToSidePanel = useCallback(() => {
    sideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <PageRoot data-testid="vault-page">
      <PageColumns>
        <MainColumn>
          <VaultHero
            title={title}
            description={description}
            variant={variant}
            illustration={illustration}
            protectedBadgeTooltip={protectedBadgeTooltip}
            apx={apx}
            tvl={tvl}
          />
          <CardsStack>
            <LossProtectionBanner />
            <EarnInfoBanner />
            <VaultChartErrorBoundary>
              <VaultPerformance
                vaultName={vaultName}
                id={SECTION_IDS.performance}
                matomo={chartMatomo}
              />
            </VaultChartErrorBoundary>
            <MetavaultAllocation
              vaultName={vaultName}
              id={SECTION_IDS.strategy}
              updatedTooltip={allocationTooltip}
            />
            <VaultInfoCard
              title="Strategy info"
              rows={strategyInfo.rows}
              links={strategyInfo.links}
            />
            <VaultRiskDisclosure>{riskDisclosure}</VaultRiskDisclosure>
          </CardsStack>
        </MainColumn>
        <SideColumn ref={sideRef}>{sidePanel}</SideColumn>
      </PageColumns>

      <EarnDisclaimers />

      <VaultFaq
        bar={
          <VaultCtaBar
            title={title}
            apx={apx.value}
            isApxLoading={apx.isLoading}
            action={action}
            onActionClick={scrollToSidePanel}
          />
        }
        // the bar leads to the side panel, so it is not needed while the panel is visible
        hideBarWhileVisible={sideRef}
      >
        {faqContent}
      </VaultFaq>
    </PageRoot>
  );
};
