import { ETH_DEPOSIT_PATH } from '../consts';
import { useEthVaultApy } from '../vault-eth/hooks/use-vault-apy';
import { useEthVaultAvailable } from '../vault-eth/hooks/use-vault-available';

/** EarnETH as other features promote it: whether it takes deposits, its APY, its page */
export const useEthVaultPromo = () => {
  // off with Earn, the vault, or its deposits
  const { isDepositEnabled } = useEthVaultAvailable();
  const { apy, isApyStale } = useEthVaultApy();
  return {
    isAvailable: isDepositEnabled,
    // a stale APY is not one to promise
    apy: isApyStale ? undefined : apy,
    href: ETH_DEPOSIT_PATH,
  };
};
