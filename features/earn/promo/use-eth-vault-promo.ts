import { ETH_DEPOSIT_PATH } from '../consts';
import { useEthVaultApy } from '../vault-eth/hooks/use-vault-apy';
import { useEthVaultAvailable } from '../vault-eth/hooks/use-vault-available';

/** EarnETH as other features promote it: whether it takes deposits, its page */
export const useEthVaultPromo = () => {
  // off with Earn, the vault, or its deposits
  const { isDepositEnabled } = useEthVaultAvailable();
  return { isAvailable: isDepositEnabled, href: ETH_DEPOSIT_PATH };
};

/** EarnETH's APY to promise; none while it is stale */
export const useEthVaultPromoApy = () => {
  const { apy, isApyStale } = useEthVaultApy();
  return isApyStale ? undefined : apy;
};
