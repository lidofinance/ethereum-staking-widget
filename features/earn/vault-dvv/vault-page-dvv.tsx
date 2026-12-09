import { TextLink } from '@lidofinance/lido-app-ui';

import { VaultDvvIcon } from 'assets/earn';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { TOKENS } from 'consts/tokens';
import { LinkInpageAnchor } from 'shared/components/link-inpage-anchor';

import { LegacyVaultPage, VaultSidePanel } from '../shared/vault-page';
import { DVV_WITHDRAW_PATH } from '../consts';

import { DVVWithdrawForm } from './withdraw';
import { useDVVStats } from './hooks/use-dvv-stats';
import { useDVVAvailable } from './hooks/use-dvv-available';
import { DVV_VAULT_DESCRIPTION } from './consts';
import { DVVFaq } from './faq/dvv-faq';
import { DVVPosition } from './components/dvv-position';
import { useDVVVaultDetails } from './components/dvv-vault-details';

const Disclosure = () => (
  <>
    <p>
      Lido DVV service relies on third-party infrastructure provided by Mellow.
      By proceeding, you are subject to Mellow’s{' '}
      <TextLink
        href="https://mellow.finance/Mellow-Terms-of-Service.pdf"
        size="inherit"
      >
        Terms of Service
      </TextLink>{' '}
      and{' '}
      <TextLink
        href="https://mellow.finance/Mellow-Privacy-Notice.pdf"
        size="inherit"
      >
        Privacy Notice
      </TextLink>
      .
    </p>
    <p>
      Note, that the vault involves protocol, slashing and other risks. You can
      find more details in the{' '}
      <LinkInpageAnchor
        pagePath={DVV_WITHDRAW_PATH}
        hash="#faq-risks-of-depositing"
      >
        FAQ
      </LinkInpageAnchor>
      .
    </p>
  </>
);

// Deposits are closed. The page shows only the withdrawal.
export const VaultPageDVV = () => {
  const { tvl, isLoading } = useDVVStats();
  const { isVaultDeprecated } = useDVVAvailable();
  const details = useDVVVaultDetails();

  return (
    <LegacyVaultPage
      title="Lido DVV"
      description={DVV_VAULT_DESCRIPTION}
      illustration={<VaultDvvIcon />}
      tvl={{ value: tvl, isLoading }}
      upgradeToken={TOKENS.dvsteth}
      isDeprecated={isVaultDeprecated}
      details={details}
      disclosure={<Disclosure />}
      faqContent={<DVVFaq />}
      backMatomoEvent={MATOMO_EARN_EVENTS_TYPES.dvvBackToAllVaults}
      sidePanel={
        <VaultSidePanel title="Withdraw" before={<DVVPosition />}>
          <DVVWithdrawForm />
        </VaultSidePanel>
      }
    />
  );
};
