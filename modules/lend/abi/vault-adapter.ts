// LidoLendVaultAdapter — the fallback exit for a lender leaving an illiquid market: pays
// what free liquidity covers in loan tokens and settles the rest against borrower
// collateral, so the payout arrives in TWO tokens.
export const LEND_VAULT_ADAPTER_ABI = [
  {
    type: 'function',
    name: 'fallbackExit',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'vault', type: 'address' },
      { name: 'shares', type: 'uint256' },
      { name: 'maxIterations', type: 'uint256' },
      { name: 'receiver', type: 'address' },
      { name: 'minExitAssets', type: 'uint256' },
      { name: 'minSharesBurned', type: 'uint256' },
    ],
    outputs: [],
  },
] as const;
