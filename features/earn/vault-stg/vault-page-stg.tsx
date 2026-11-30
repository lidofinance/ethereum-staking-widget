import { TextLink } from '@lidofinance/lido-app-ui';

import { VaultStgIcon } from 'assets/earn';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { LinkInpageAnchor } from 'shared/components/link-inpage-anchor';

import { LegacyVaultPage, VaultSidePanel } from '../shared/vault-page';
import {
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
  STG_DEPOSIT_PATH,
  STG_WITHDRAW_PATH,
} from '../consts';

import { STGDepositForm } from './deposit';
import { STGWithdrawForm } from './withdraw';
import { useSTGStats } from './hooks/use-stg-stats';
import { useSTGAvailable } from './hooks/use-stg-available';
import { STG_VAULT_DESCRIPTION } from './consts';
import { STGPosition } from './components/stg-position';
import { STGFaq } from './faq/stg-faq';
import { useSTGVaultDetails } from './components/stg-vault-details';
import { Allocation } from './allocation';

type VaultAction =
  typeof EARN_VAULT_DEPOSIT_SLUG | typeof EARN_VAULT_WITHDRAW_SLUG;

const ROUTES = {
  [EARN_VAULT_DEPOSIT_SLUG]: STG_DEPOSIT_PATH,
  [EARN_VAULT_WITHDRAW_SLUG]: STG_WITHDRAW_PATH,
};

const MATOMO = {
  [EARN_VAULT_DEPOSIT_SLUG]: MATOMO_EARN_EVENTS_TYPES.strategyDepositTab,
  [EARN_VAULT_WITHDRAW_SLUG]: MATOMO_EARN_EVENTS_TYPES.strategyWithdrawalTab,
};

const Disclosure = ({ action }: { action: VaultAction }) => (
  <>
    <p>
      stRATEGY’s service relies on third-party infrastructure provided by
      Mellow. By proceeding, you are subject to Mellow’s{' '}
      <TextLink
        href="https://mellow.finance/Runtime-Labs-Vault-Legal-Notice.pdf"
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

export const VaultPageSTG = ({ action }: { action: VaultAction }) => {
  const { totalTvlUsd, isLoading } = useSTGStats();
  const { isVaultDeprecated } = useSTGAvailable();
  const details = useSTGVaultDetails();

  return (
    <LegacyVaultPage
      title="Lido stRATEGY"
      description={STG_VAULT_DESCRIPTION}
      illustration={<VaultStgIcon />}
      tvl={{ value: totalTvlUsd, isLoading }}
      isUpgradable
      isDeprecated={isVaultDeprecated}
      details={details}
      extraCards={<Allocation />}
      disclosure={<Disclosure action={action} />}
      faqContent={<STGFaq />}
      backMatomoEvent={MATOMO_EARN_EVENTS_TYPES.strategyBackToAllVaults}
      sidePanel={
        <VaultSidePanel
          action={action}
          routes={ROUTES}
          matomo={MATOMO}
          before={<STGPosition />}
        >
          {action === EARN_VAULT_DEPOSIT_SLUG ? (
            <STGDepositForm />
          ) : (
            <STGWithdrawForm />
          )}
        </VaultSidePanel>
      }
    />
  );
};
