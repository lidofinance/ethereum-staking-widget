import { useEffect, type ComponentType } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { PageContent } from '@lidofinance/lido-app-ui';

import { EARN_PATH } from 'consts/urls';
import { VaultPageDVV, VaultPageGGV, VaultPageSTG } from 'features/earn';
import {
  type EarnVaultKey,
  type EarnLegacyVaultKey,
  EARN_VAULTS,
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
} from 'features/earn/consts';
import { EthVaultPage } from 'features/earn/vault-eth';
import { VaultPageUSD } from 'features/earn/vault-usd';
import { useEarnVaultGuard } from 'features/earn/shared/hooks/use-earn-vault-guard';
import { isLegacyVault } from 'features/earn/shared/utils/is-legacy-vault';
import { getDefaultStaticProps } from 'utilsApi/get-default-static-props';

import type { GetStaticPaths } from 'next';

type PageParams = {
  vault: EarnVaultKey;
  action: typeof EARN_VAULT_DEPOSIT_SLUG | typeof EARN_VAULT_WITHDRAW_SLUG;
};

// EARN_LEGACY_VAULTS splits the vaults. The map types fail if a key is missing or extra.
// Next 12 Babel cannot parse `satisfies`, so use type annotations.
const VAULT_PAGES: Record<
  Exclude<EarnVaultKey, EarnLegacyVaultKey>,
  ComponentType<{ action: PageParams['action'] }>
> = {
  eth: EthVaultPage,
  usd: VaultPageUSD,
};

// Legacy vaults are closed for deposits and have only the withdraw page
const LEGACY_VAULT_PAGES: Record<EarnLegacyVaultKey, ComponentType> = {
  ggv: VaultPageGGV,
  dvv: VaultPageDVV,
  strategy: VaultPageSTG,
};

// next.config.mjs redirects on the server. This one covers IPFS and client navigation.
const LegacyDepositRedirect = ({ vault }: { vault: EarnVaultKey }) => {
  const router = useRouter();
  useEffect(() => {
    if (!router.isReady) return;
    const { vault: _vault, action: _action, ...query } = router.query;
    void router.replace({
      pathname: `${EARN_PATH}/${vault}/${EARN_VAULT_WITHDRAW_SLUG}`,
      query,
    });
  }, [router, router.isReady, vault]);
  return null;
};

export const getStaticPaths: GetStaticPaths = async () => {
  const paths: { params: { vault: string; action: string } }[] = [];
  EARN_VAULTS.forEach((vault) => {
    paths.push(
      { params: { vault, action: EARN_VAULT_DEPOSIT_SLUG } },
      { params: { vault, action: EARN_VAULT_WITHDRAW_SLUG } },
    );
  });
  return { paths, fallback: false };
};

export const getStaticProps = getDefaultStaticProps<PageParams, PageParams>(
  '/earn',
  async ({ params, previewData }) => {
    const vault = params?.vault;
    const action = params?.action;

    const vaults = previewData?.manifest?.config.earnVaults ?? [];

    // if vault is disabled by config
    // or action is not valid
    // 404
    if (
      !vaults.some((v) => v.name === vault) ||
      (action != EARN_VAULT_DEPOSIT_SLUG && action != EARN_VAULT_WITHDRAW_SLUG)
    ) {
      return { notFound: true };
    }

    return {
      props: {
        vault: vault as PageParams['vault'],
        action: action,
      },
    };
  },
);

const renderVaultPage = ({ vault, action }: PageParams) => {
  if (!isLegacyVault(vault)) {
    const VaultPage = VAULT_PAGES[vault];
    return <VaultPage action={action} />;
  }
  if (action === EARN_VAULT_DEPOSIT_SLUG) {
    return <LegacyDepositRedirect vault={vault} />;
  }
  const LegacyVaultPage = LEGACY_VAULT_PAGES[vault];
  return <LegacyVaultPage />;
};

export default function VaultActionPage({ vault, action }: PageParams) {
  useEarnVaultGuard(vault);
  const vaultTitle = vault.toUpperCase();

  return (
    <PageContent>
      <Head>
        <title>{`${vaultTitle} ${action} | Earn | Lido`}</title>
        <meta
          name="description"
          content={`${vaultTitle} vault ${action} on Lido`}
        />
      </Head>

      {renderVaultPage({ vault, action })}
    </PageContent>
  );
}
