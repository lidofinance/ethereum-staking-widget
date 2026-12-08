import { TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { VaultGgvIcon } from 'assets/earn';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { LinkInpageAnchor } from 'shared/components/link-inpage-anchor';

import { LegacyVaultPage, VaultSidePanel } from '../shared/vault-page';
import { GGV_WITHDRAW_PATH } from '../consts';

import { GGVWithdrawForm, GGVWithdrawRequests } from './withdraw';
import { useGGVStats } from './hooks/use-ggv-stats';
import { useGGVAvailable } from './hooks/use-ggv-available';
import { GGV_VAULT_DESCRIPTION } from './consts';
import { GGVFaq } from './faq/ggv-faq';
import { GGVPosition } from './components/ggv-position';
import { useGGVVaultDetails } from './components/ggv-vault-details';

const Disclosure = () => (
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
        pagePath={GGV_WITHDRAW_PATH}
        hash="#faq-what-are-risks-outlined-in-the-vault"
      >
        FAQ
      </LinkInpageAnchor>
      .
    </p>
  </>
);

// Deposits are closed. The page shows only the withdrawal.
export const VaultPageGGV = () => {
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
      disclosure={<Disclosure />}
      faqContent={<GGVFaq />}
      backMatomoEvent={MATOMO_EARN_EVENTS_TYPES.ggvBackToAllVaults}
      sidePanel={
        <VaultSidePanel
          title="Withdraw"
          before={<GGVPosition requests={<GGVWithdrawRequests />} />}
        >
          <GGVWithdrawForm />
        </VaultSidePanel>
      }
    />
  );
};
