import { TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { FaqLink } from 'shared/faq';
import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { LegacyVaultPage, VaultSidePanel } from '../shared/vault-page';
import { GGV_WITHDRAW_PATH } from '../consts';
import { GGVWithdrawForm, GGVWithdrawRequests } from './withdraw';
import { useGGVStats } from './hooks/use-ggv-stats';
import { useGGVAvailable } from './hooks/use-ggv-available';
import { GGV_VAULT_DESCRIPTION } from './consts';
import { GGVFaq, RISKS_FAQ_ID } from './faq/ggv-faq';
import { GGVPosition } from './components/ggv-position';
import { useGGVVaultDetails } from './components/ggv-vault-details';

import { VaultGgvIcon } from 'assets/earn';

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
      <FaqLink pagePath={GGV_WITHDRAW_PATH} entry={RISKS_FAQ_ID}>
        FAQ
      </FaqLink>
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
      isDeprecated={isVaultDeprecated}
      details={details}
      disclosure={<Disclosure />}
      faqContent={<GGVFaq />}
      backMatomoEvent={MATOMO_EARN_EVENTS_TYPES.ggvBackToAllVaults}
      sidePanel={
        <TransactionStageModalProvider>
          <VaultSidePanel
            title="Withdraw"
            before={<GGVPosition requests={<GGVWithdrawRequests />} />}
          >
            <GGVWithdrawForm />
          </VaultSidePanel>
        </TransactionStageModalProvider>
      }
    />
  );
};
