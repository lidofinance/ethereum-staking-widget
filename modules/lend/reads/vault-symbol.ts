import type { Address, PublicClient } from 'viem';
import { LEND_ABIS } from '../abi';

export const readVaultSymbol = async (
  client: PublicClient,
  address: Address,
) => {
  const symbol = await client.readContract({
    address,
    abi: LEND_ABIS.lendVault,
    functionName: 'symbol',
  });
  if (!/^[A-Za-z0-9.-]+$/.test(symbol)) throw new Error('Invalid vault symbol');
  return symbol;
};
