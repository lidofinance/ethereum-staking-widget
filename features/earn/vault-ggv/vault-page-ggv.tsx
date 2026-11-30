import { TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { VaultGgvIcon } from 'assets/earn';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { LinkInpageAnchor } from 'shared/components/link-inpage-anchor';

import { LegacyVaultPage, VaultSidePanel } from '../shared/vault-page';
import {
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
  GGV_DEPOSIT_PATH,
  GGV_WITHDRAW_PATH,
} from '../consts';

import { GGVDepositForm } from './deposit';
import { GGVWithdrawForm } from './withdraw';
import { useGGVStats } from './hooks/use-ggv-stats';
import { useGGVAvailable } from './hooks/use-ggv-available';
import { GGV_VAULT_DESCRIPTION } from './consts';
import { GGVFaq } from './faq/ggv-faq';
import { GGVPosition } from './components/ggv-position';
import { useGGVVaultDetails } from './components/ggv-vault-details';

type VaultAction =
  typeof EARN_VAULT_DEPOSIT_SLUG | typeof EARN_VAULT_WITHDRAW_SLUG;

const ROUTES = {
  [EARN_VAULT_DEPOSIT_SLUG]: GGV_DEPOSIT_PATH,
  [EARN_VAULT_WITHDRAW_SLUG]: GGV_WITHDRAW_PATH,
};

const MATOMO = {
  [EARN_VAULT_DEPOSIT_SLUG]: MATOMO_EARN_EVENTS_TYPES.ggvDepositTabClick,
  [EARN_VAULT_WITHDRAW_SLUG]: MATOMO_EARN_EVENTS_TYPES.ggvWithdrawTabClick,
};

const Disclosure = ({ action }: { action: VaultAction }) => (
  <>
    <p>
      Lido GGV service relies on third-party infrastructure provided by Veda. By
      proceeding, you are subject to Veda’s{' '}
      <TextLink href="https://veda.tech/terms" size="inherit">
        Terms of Service
      </TextLink>{' '}
      and{' '}
      <TextLink href="https://veda.tech/privacy-policy" size="inherit">
        Privacy Policy
      </TextLink>{' '}
      as well as{' '}
      <TextLink href={`${config.rootOrigin}/terms-of-use`} size="inherit">
        Lido’s Terms of Use
      </TextLink>
      .
    </p>
    <p>
      Note, that the vault involves protocol, slashing and other risks. You can
      find more details in the{' '}
      <LinkInpageAnchor
        pagePath={ROUTES[action]}
        hash="#faq-what-are-risks-outlined-in-the-vault"
      >
        FAQ
      </LinkInpageAnchor>
      .
    </p>
  </>
);

export const VaultPageGGV = ({ action }: { action: VaultAction }) => {
  const { tvl, isLoading } = useGGVStats();
  const { isVaultDeprecated } = useGGVAvailable();
  const details = useGGVVaultDetails();

  return (
    <LegacyVaultPage
      title="Lido GGV"
      description={GGV_VAULT_DESCRIPTION}
      illustration={<VaultGgvIcon />}
      tvl={{ value: tvl, isLoading }}
      // EarnETH does not accept GG
      isUpgradable={false}
      isDeprecated={isVaultDeprecated}
      details={details}
      disclosure={<Disclosure action={action} />}
      faqContent={<GGVFaq />}
      backMatomoEvent={MATOMO_EARN_EVENTS_TYPES.ggvBackToAllVaults}
      sidePanel={
        <VaultSidePanel
          action={action}
          routes={ROUTES}
          matomo={MATOMO}
          before={<GGVPosition />}
        >
          {action === EARN_VAULT_DEPOSIT_SLUG ? (
            <GGVDepositForm />
          ) : (
            <GGVWithdrawForm />
          )}
        </VaultSidePanel>
      }
    />
  );
};
