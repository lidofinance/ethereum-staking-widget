import { TextLink } from '@lidofinance/lido-app-ui';

import { VaultDvvIcon } from 'assets/earn';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo/matomo-earn-events';
import { LinkInpageAnchor } from 'shared/components/link-inpage-anchor';

import { LegacyVaultPage, VaultSidePanel } from '../shared/vault-page';
import {
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
  DVV_DEPOSIT_PATH,
  DVV_WITHDRAW_PATH,
} from '../consts';

import { DVVDepositForm } from './deposit';
import { DVVWithdrawForm } from './withdraw';
import { useDVVStats } from './hooks/use-dvv-stats';
import { useDVVAvailable } from './hooks/use-dvv-available';
import { DVV_VAULT_DESCRIPTION } from './consts';
import { DVVFaq } from './faq/dvv-faq';
import { DVVPosition } from './components/dvv-position';
import { useDVVVaultDetails } from './components/dvv-vault-details';

type VaultAction =
  typeof EARN_VAULT_DEPOSIT_SLUG | typeof EARN_VAULT_WITHDRAW_SLUG;

const ROUTES = {
  [EARN_VAULT_DEPOSIT_SLUG]: DVV_DEPOSIT_PATH,
  [EARN_VAULT_WITHDRAW_SLUG]: DVV_WITHDRAW_PATH,
};

const MATOMO = {
  [EARN_VAULT_DEPOSIT_SLUG]: MATOMO_EARN_EVENTS_TYPES.dvvDepositTabClick,
  [EARN_VAULT_WITHDRAW_SLUG]: MATOMO_EARN_EVENTS_TYPES.dvvWithdrawTabClick,
};

const Disclosure = ({ action }: { action: VaultAction }) => (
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
        pagePath={ROUTES[action]}
        hash="#faq-risks-of-depositing"
      >
        FAQ
      </LinkInpageAnchor>
      .
    </p>
  </>
);

export const VaultPageDVV = ({ action }: { action: VaultAction }) => {
  const { tvl, isLoading } = useDVVStats();
  const { isVaultDeprecated } = useDVVAvailable();
  const details = useDVVVaultDetails();

  return (
    <LegacyVaultPage
      title="Lido DVV"
      description={DVV_VAULT_DESCRIPTION}
      illustration={<VaultDvvIcon />}
      tvl={{ value: tvl, isLoading }}
      isUpgradable
      isDeprecated={isVaultDeprecated}
      details={details}
      disclosure={<Disclosure action={action} />}
      faqContent={<DVVFaq />}
      backMatomoEvent={MATOMO_EARN_EVENTS_TYPES.dvvBackToAllVaults}
      sidePanel={
        <VaultSidePanel
          action={action}
          routes={ROUTES}
          matomo={MATOMO}
          before={<DVVPosition />}
        >
          {action === EARN_VAULT_DEPOSIT_SLUG ? (
            <DVVDepositForm />
          ) : (
            <DVVWithdrawForm />
          )}
        </VaultSidePanel>
      }
    />
  );
};
