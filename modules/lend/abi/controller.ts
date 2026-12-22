// LidoLendMarketController — the aggregate borrower snapshot + limit/state getters.
export const LEND_CONTROLLER_ABI = [
  {
    type: 'function',
    name: 'positionOf',
    stateMutability: 'view',
    inputs: [{ name: 'borrower', type: 'address' }],
    outputs: [
      {
        type: 'tuple',
        components: [
          { name: 'active', type: 'uint256' },
          { name: 'activating', type: 'uint256' },
          { name: 'dust', type: 'uint256' },
          { name: 'unlockTime', type: 'uint256' },
          { name: 'flagCount', type: 'uint256' },
          { name: 'banned', type: 'bool' },
          { name: 'debtAssets', type: 'uint256' },
          { name: 'settlementLtv', type: 'uint256' },
          { name: 'isNextToSettle', type: 'bool' },
          { name: 'personalSliceAssets', type: 'uint256' },
          { name: 'queueRootSliceAssets', type: 'uint256' },
        ],
      },
    ],
  },
  {
    type: 'function',
    name: 'maxDeposit',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'maxWithdrawableAssets',
    stateMutability: 'view',
    inputs: [{ name: 'supplier', type: 'address' }],
    outputs: [{ type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'hasBadDebt',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'isFrozen',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'isPaused',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'hasInstantActivation',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ type: 'bool' }],
  },
  // `minDepositAmount` is a hard revert floor on a collateral deposit; `minActivationAmount`
  // is the dust threshold. Read on-chain so a governance retune can't desync the UI.
  {
    type: 'function',
    name: 'collateralActivationConfig',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      {
        type: 'tuple',
        components: [
          { name: 'minActivationDelay', type: 'uint40' },
          { name: 'maxActivationDelay', type: 'uint40' },
          { name: 'maxDelayInflow', type: 'uint128' },
          { name: 'minDepositAmount', type: 'uint128' },
          { name: 'activatingLockDuration', type: 'uint40' },
          { name: 'minActivationAmount', type: 'uint128' },
          { name: 'maxGuardiansQuorumDelay', type: 'uint40' },
          { name: 'delayPerStrike', type: 'uint40' },
          { name: 'delayPerSuspect', type: 'uint40' },
        ],
      },
    ],
  },
] as const;
