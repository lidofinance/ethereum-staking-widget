import { GetStaticPaths } from 'next';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import { EARN_PATH } from 'consts/urls';
import { getDefaultStaticProps } from 'utilsApi/get-default-static-props';

import {
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
  EARN_VAULTS,
  EarnVaultKey,
} from 'features/earn/consts';
import { isLegacyVault } from 'features/earn/shared/utils/is-legacy-vault';

type PageParams = {
  vault: EarnVaultKey;
};

export const getStaticPaths: GetStaticPaths<PageParams> = async () => {
  return {
    paths: EARN_VAULTS.map((vault) => ({ params: { vault } })),
    fallback: false,
  };
};

export const getStaticProps = getDefaultStaticProps(
  '/earn',
  async ({ params, previewData }) => {
    const vaultSlug = params?.vault;

    const vaults = previewData?.manifest?.config.earnVaults ?? [];

    if (!vaults.some((vault) => vault.name === vaultSlug)) {
      return { notFound: true };
    }

    return { props: { vault: vaultSlug } };
  },
);

export default function VaultRedirect({ vault }: PageParams) {
  const router = useRouter();
  useEffect(() => {
    if (!router.isReady) return;
    const { vault: _vault, ...query } = router.query;
    // legacy vaults are closed for deposits
    const action = isLegacyVault(vault)
      ? EARN_VAULT_WITHDRAW_SLUG
      : EARN_VAULT_DEPOSIT_SLUG;
    void router.replace({
      pathname: `${EARN_PATH}/${vault}/${action}`,
      query,
    });
  }, [router, router.isReady, vault]);
  return null;
}
