import { TextLink } from '@lidofinance/lido-app-ui';

import { MATOMO_EARN_EVENTS_TYPES } from 'consts/matomo';
import { TOKENS } from 'consts/tokens';
import { FaqLink } from 'shared/faq';
import { TransactionStageModalProvider } from 'shared/transaction-stage-modal';

import { LegacyVaultPage, VaultSidePanel } from '../shared/vault-page';
import { STG_WITHDRAW_PATH } from '../consts';
import { STGDepositRequests } from './deposit';
import { STGWithdrawForm, STGWithdrawRequests } from './withdraw';
import { useSTGStats } from './hooks/use-stg-stats';
import { useSTGAvailable } from './hooks/use-stg-available';
import { STG_VAULT_DESCRIPTION } from './consts';
import { STGPosition } from './components/stg-position';
import { STGFaq, RISKS_FAQ_ID } from './faq/stg-faq';
import { useSTGVaultDetails } from './components/stg-vault-details';
import { Allocation } from './allocation';

import { VaultStgIcon } from 'assets/earn';

const Disclosure = () => (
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
      <FaqLink pagePath={STG_WITHDRAW_PATH} entry={RISKS_FAQ_ID}>
        FAQ
      </FaqLink>
      .
    </p>
  </>
);

// Deposits are closed. The page shows only the withdrawal.
export const VaultPageSTG = () => {
  const { totalTvlUsd, isLoading } = useSTGStats();
  const { isVaultDeprecated } = useSTGAvailable();
  const details = useSTGVaultDetails();

  return (
    <LegacyVaultPage
      title="Lido stRATEGY"
      description={STG_VAULT_DESCRIPTION}
      illustration={<VaultStgIcon />}
      tvl={{ value: totalTvlUsd, isLoading }}
      upgradeToken={TOKENS.streth}
      isDeprecated={isVaultDeprecated}
      details={details}
      extraCards={<Allocation />}
      disclosure={<Disclosure />}
      faqContent={<STGFaq />}
      backMatomoEvent={MATOMO_EARN_EVENTS_TYPES.strategyBackToAllVaults}
      sidePanel={
        <TransactionStageModalProvider>
          <VaultSidePanel
            title="Withdraw"
            before={
              <STGPosition
                requests={
                  // old deposit requests still need Cancel and Claim
                  <>
                    <STGDepositRequests />
                    <STGWithdrawRequests />
                  </>
                }
              />
            }
          >
            <STGWithdrawForm />
          </VaultSidePanel>
        </TransactionStageModalProvider>
      }
    />
  );
};
