export const LEND_GUARDIAN_SIGNALS_ABI = [
  {
    type: 'function',
    name: 'getQuorumFrontier',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint40' }],
  },
  {
    type: 'event',
    name: 'Heartbeat',
    inputs: [
      { name: 'guardian', type: 'address', indexed: true },
      { name: 'blockNumber', type: 'uint256', indexed: false },
      { name: 'timestamp', type: 'uint256', indexed: false },
      { name: 'data', type: 'bytes', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'Banned',
    inputs: [
      { name: 'marketId', type: 'bytes32', indexed: true },
      { name: 'account', type: 'address', indexed: true },
    ],
  },
] as const;
