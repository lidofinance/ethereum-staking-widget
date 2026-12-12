import { Navigate, useLocation, useParams } from 'react-router';

import { EARN_PATH } from 'consts/urls';
import {
  EARN_VAULT_DEPOSIT_SLUG,
  EARN_VAULT_WITHDRAW_SLUG,
  EARN_VAULTS,
  type EarnVaultKey,
} from 'features/earn/consts';
import { isLegacyVault } from 'features/earn/shared/utils/is-legacy-vault';

import NotFoundPage from './not-found';

/** `/earn/:vault`: the vault's default action, query kept */
export default function EarnVaultRedirect() {
  const { vault } = useParams<{ vault: string }>();
  const { search } = useLocation();

  if (!vault || !(EARN_VAULTS as readonly string[]).includes(vault)) {
    return <NotFoundPage />;
  }
  // legacy vaults are closed for deposits
  const action = isLegacyVault(vault as EarnVaultKey)
    ? EARN_VAULT_WITHDRAW_SLUG
    : EARN_VAULT_DEPOSIT_SLUG;
  return <Navigate replace to={`${EARN_PATH}/${vault}/${action}${search}`} />;
}
