import { Navigate, useLocation, useParams } from 'react-router';
import { Helmet } from 'react-helmet-async';
import { PageContent } from '@lidofinance/lido-app-ui';

import { EARN_PATH } from 'consts/urls';
import { VaultPageDVV, VaultPageGGV, VaultPageSTG } from 'features/earn';
import {
  type EarnLegacyVaultKey,
  type EarnVaultKey,
  EARN_VAULTS,
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
} from 'features/earn/consts';
import { EthVaultPage } from 'features/earn/vault-eth';
import { VaultPageUSD } from 'features/earn/vault-usd';
import { useEarnVaultGuard } from 'features/earn/shared/hooks/use-earn-vault-guard';
import { isLegacyVault } from 'features/earn/shared/utils/is-legacy-vault';

import NotFoundPage from './not-found';

import type { ComponentType } from 'react';

type EarnVaultAction =
  typeof EARN_VAULT_DEPOSIT_SLUG | typeof EARN_VAULT_WITHDRAW_SLUG;

// EARN_LEGACY_VAULTS splits the vaults; the map types fail on a missing or extra key
const VAULT_PAGES = {
  eth: EthVaultPage,
  usd: VaultPageUSD,
} satisfies Record<
  Exclude<EarnVaultKey, EarnLegacyVaultKey>,
  ComponentType<{ action: EarnVaultAction }>
>;

// legacy vaults are closed for deposits and have only the withdraw page
const LEGACY_VAULT_PAGES = {
  ggv: VaultPageGGV,
  dvv: VaultPageDVV,
  strategy: VaultPageSTG,
} satisfies Record<EarnLegacyVaultKey, ComponentType>;

type VaultActionPageProps = {
  vault: EarnVaultKey;
  action: EarnVaultAction;
};

const VaultPage = ({ vault, action }: VaultActionPageProps) => {
  const { search } = useLocation();
  if (!isLegacyVault(vault)) {
    const Page = VAULT_PAGES[vault];
    return <Page action={action} />;
  }
  if (action === EARN_VAULT_DEPOSIT_SLUG) {
    return (
      <Navigate
        replace
        to={`${EARN_PATH}/${vault}/${EARN_VAULT_WITHDRAW_SLUG}${search}`}
      />
    );
  }
  const LegacyPage = LEGACY_VAULT_PAGES[vault];
  return <LegacyPage />;
};

const VaultActionPage = ({ vault, action }: VaultActionPageProps) => {
  useEarnVaultGuard(vault);
  const vaultTitle = vault.toUpperCase();

  return (
    <PageContent>
      <Helmet>
        <title>{`${vaultTitle} ${action} | Earn | Lido`}</title>
        <meta
          name="description"
          content={`${vaultTitle} vault ${action} on Lido`}
        />
      </Helmet>
      <VaultPage vault={vault} action={action} />
    </PageContent>
  );
};

/** `/earn/:vault/:action`; unknown vault or action is a 404 */
export default function EarnVaultActionRoute() {
  const { vault, action } = useParams<{ vault: string; action: string }>();

  if (
    !vault ||
    !(EARN_VAULTS as readonly string[]).includes(vault) ||
    (action !== EARN_VAULT_DEPOSIT_SLUG && action !== EARN_VAULT_WITHDRAW_SLUG)
  ) {
    return <NotFoundPage />;
  }

  return <VaultActionPage vault={vault as EarnVaultKey} action={action} />;
}
