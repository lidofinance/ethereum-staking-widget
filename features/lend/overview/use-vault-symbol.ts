import { skipToken, useQuery } from '@tanstack/react-query';
import { usePublicClient } from 'wagmi';
import { STRATEGY_LAZY } from 'consts/react-query-strategies';
import type { MarketSnapshot } from 'modules/lend/reads';
import { readVaultSymbol } from 'modules/lend/reads/vault-symbol';

export const useVaultSymbol = ({
  chainId,
  deployment,
  market,
}: MarketSnapshot) => {
  const client = usePublicClient({ chainId });
  return useQuery({
    ...STRATEGY_LAZY,
    queryKey: ['lend', 'vault-symbol', chainId, deployment, market.vault],
    queryFn: client ? () => readVaultSymbol(client, market.vault) : skipToken,
    retry: 1,
  });
};
