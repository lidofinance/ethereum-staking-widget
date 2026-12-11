import { useState, type FC } from 'react';

import {
  DisclaimerSection,
  AprDisclaimer,
  LegalDisclaimer,
  ButtonInline,
} from 'shared/components';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';

import { useEarnState } from '../shared/hooks/use-earn-state';
import { DrawerRight } from '../shared/drawer-right';
import { UpgradeCardVaultsList } from '../shared/upgrade-card-vaults-list';
import { SmartSuggest } from '../smart-suggest';
import { EarnInfoBanner } from '../shared/v2/earn-info-banner';

import { VaultCardGGV } from '../vault-ggv/vault-card-ggv-v2';
import { VaultCardDVV } from '../vault-dvv/vault-card-dvv-v2';
import { VaultCardSTG } from '../vault-stg/vault-card-stg-v2';
import { UsdVaultCard } from '../vault-usd';
import { EthVaultCard } from '../vault-eth';

import {
  AccordionTitle,
  CardsStack,
  ListFooter,
  ListSubtitle,
  ListWrapper,
  AccordionTransparentStyled,
} from './styles';

const VAULT_CARDS = {
  ggv: VaultCardGGV,
  dvv: VaultCardDVV,
  strategy: VaultCardSTG,
  usd: UsdVaultCard,
  eth: EthVaultCard,
};

export const EarnVaultsList: FC = () => {
  const { earnVaultsEnabled } = useEarnState();
  const [isDrawerRightOpen, setIsDrawerRightOpen] = useState(false);
  const [isAccordionAnimating, setIsAccordionAnimating] = useState(false);

  const actualVaults = [] as typeof earnVaultsEnabled;
  const deprecatedVaults = [] as typeof earnVaultsEnabled;

  earnVaultsEnabled.forEach((vault) => {
    if (vault.deprecated) {
      deprecatedVaults.push(vault);
    } else {
      actualVaults.push(vault);
    }
  });

  const hasDeprecatedVaults = deprecatedVaults.length > 0;

  return (
    <>
      <ListSubtitle>
        Deploy ETH and USD stablecoins into DeFi vaults for&nbsp;on&#8209;chain
        rewards through the world&apos;s leading protocols.
        <br />
        <ButtonInline
          onClick={(event) => {
            event.preventDefault();
            trackMatomoEvent(MATOMO_EARN_EVENTS_TYPES.earnListHowLidoEarnWorks);
            setIsDrawerRightOpen(true);
          }}
          data-testid="how-lido-earn-works-button"
        >
          How Lido Earn Works
        </ButtonInline>
      </ListSubtitle>
      <ListWrapper>
        <EarnInfoBanner />
        <SmartSuggest />
        <UpgradeCardVaultsList setIsDrawerRightOpen={setIsDrawerRightOpen} />
        <CardsStack>
          {actualVaults.map((vault) => {
            const VaultCard = VAULT_CARDS[vault.name];
            return <VaultCard key={vault.name} />;
          })}
        </CardsStack>

        <ListFooter>
          {hasDeprecatedVaults && (
            <AccordionTransparentStyled
              data-animating={isAccordionAnimating || undefined}
              onExpand={() => setIsAccordionAnimating(false)}
              onCollapse={() => setIsAccordionAnimating(false)}
              summary={
                <AccordionTitle
                  data-testid="upgrading-vaults"
                  onClick={() => setIsAccordionAnimating(true)}
                >
                  Legacy vaults
                </AccordionTitle>
              }
              withoutBorder
              data-testid="deprecated-vaults-list"
              // collapsed cards would carry snow, and it flickers on toggle
              data-snow-skip
            >
              <CardsStack>
                {deprecatedVaults.map((vault) => {
                  const VaultCard = VAULT_CARDS[vault.name];
                  return <VaultCard key={vault.name} />;
                })}
              </CardsStack>
            </AccordionTransparentStyled>
          )}

          <DisclaimerSection>
            <AprDisclaimer mentionAPY />
            <LegalDisclaimer />
          </DisclaimerSection>
        </ListFooter>
      </ListWrapper>
      <DrawerRight
        onClose={() => setIsDrawerRightOpen(false)}
        isOpen={isDrawerRightOpen}
      />
    </>
  );
};
