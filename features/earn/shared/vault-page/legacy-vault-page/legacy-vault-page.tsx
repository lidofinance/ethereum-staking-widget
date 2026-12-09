import { IconArrowLeft } from '@lidofinance/lido-app-ui';

import { EARN_PATH } from 'consts/urls';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { FaqDrawer } from 'shared/faq';
import { EARN_FAQ_TEST_IDS } from 'features/earn/shared/faq';

import { EarnDisclaimers } from '../../disclaimers';
import {
  VaultInfoCard,
  type VaultInfoLink,
  type VaultInfoRow,
} from '../vault-info-card';
import {
  CardsStack,
  MainColumn,
  PageColumns,
  PageRoot,
  SideColumn,
} from '../styles';
import { LegacyVaultHero } from './legacy-vault-hero';
import { LegacyVaultDisclosure } from './legacy-vault-disclosure';
import { BackLink, BackLinkRow } from './styles';

import type { ReactNode } from 'react';
import type { MATOMO_EVENT_TYPE } from 'consts/matomo';
import type { VaultTvl } from '../types';

type LegacyVaultPageProps = {
  title: string;
  description: string;
  illustration: ReactNode;
  tvl: VaultTvl;
  isUpgradable: boolean;
  isDeprecated?: boolean;
  details: { rows: VaultInfoRow[]; links: VaultInfoLink[] };
  // Cards between "Vault details" and "Disclosure". Only stRATEGY uses it (allocation).
  extraCards?: ReactNode;
  disclosure: ReactNode;
  sidePanel: ReactNode;
  faqContent: ReactNode;
  backMatomoEvent?: MATOMO_EVENT_TYPE;
};

export const LegacyVaultPage = ({
  title,
  description,
  illustration,
  tvl,
  isUpgradable,
  isDeprecated,
  details,
  extraCards,
  disclosure,
  sidePanel,
  faqContent,
  backMatomoEvent,
}: LegacyVaultPageProps) => (
  <PageRoot data-testid="vault-page">
    <BackLinkRow>
      <BackLink
        href={EARN_PATH}
        variant="secondary"
        onClick={() => {
          if (backMatomoEvent) trackMatomoEvent(backMatomoEvent);
        }}
        dataTestId={{ root: 'btn-back' }}
      >
        <IconArrowLeft aria-hidden="true" />
        Back to all vaults
      </BackLink>
    </BackLinkRow>

    <PageColumns>
      <MainColumn>
        <LegacyVaultHero
          title={title}
          description={description}
          illustration={illustration}
          tvl={tvl}
          isUpgradable={isUpgradable}
          isDeprecated={isDeprecated}
        />
        <CardsStack>
          <VaultInfoCard
            title="Vault details"
            rows={details.rows}
            links={details.links}
          />
          {extraCards}
          <LegacyVaultDisclosure>{disclosure}</LegacyVaultDisclosure>
        </CardsStack>
      </MainColumn>
      <SideColumn>{sidePanel}</SideColumn>
    </PageColumns>

    <EarnDisclaimers />

    <FaqDrawer dataTestId={EARN_FAQ_TEST_IDS}>{faqContent}</FaqDrawer>
  </PageRoot>
);
