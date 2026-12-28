import { erc20Abi, type Address, type PublicClient } from 'viem';

// the symbol goes to the wallet's "add token" request
const VAULT_SYMBOL_PATTERN = /^[A-Za-z0-9.-]+$/;

export const readLendVaultSymbol = async (
  publicClient: PublicClient,
  vault: Address,
) => {
  const symbol = await publicClient.readContract({
    address: vault,
    abi: erc20Abi,
    functionName: 'symbol',
  });
  if (!VAULT_SYMBOL_PATTERN.test(symbol))
    throw new Error('Invalid vault symbol');
  return symbol;
};
