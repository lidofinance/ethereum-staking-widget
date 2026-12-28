import { MARKET_PARAMS, MARKET_STRUCT } from './market-structs';

export const LEND_IRM_ABI = [
  {
    type: 'function',
    name: 'borrowRateView',
    stateMutability: 'view',
    inputs: [
      { ...MARKET_PARAMS, name: 'marketParams' },
      { ...MARKET_STRUCT, name: 'market' },
    ],
    outputs: [{ type: 'uint256' }],
  },
] as const;

// The market's `irm` is an IrmRouter proxy; the model behind it is either of the two below.
export const LEND_IRM_ROUTER_ABI = [
  {
    type: 'function',
    name: 'marketIrm',
    stateMutability: 'view',
    inputs: [{ name: 'id', type: 'bytes32' }],
    outputs: [{ type: 'address' }],
  },
] as const;

export const LEND_ADAPTIVE_CURVE_IRM_ABI = [
  {
    type: 'function',
    name: 'marketCurveConfig',
    stateMutability: 'view',
    inputs: [{ name: 'id', type: 'bytes32' }],
    outputs: [{ type: 'address' }],
  },
  {
    type: 'function',
    name: 'rateAtTarget',
    stateMutability: 'view',
    inputs: [{ name: 'id', type: 'bytes32' }],
    outputs: [{ type: 'int256' }],
  },
] as const;

export const LEND_ADAPTIVE_CURVE_CONFIG_ABI = [
  {
    type: 'function',
    name: 'getCurveParams',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      {
        type: 'tuple',
        components: [
          { name: 'curveSteepness', type: 'int256' },
          { name: 'adjustmentSpeed', type: 'int256' },
          { name: 'targetUtilization', type: 'int256' },
          { name: 'initialRateAtTarget', type: 'int256' },
          { name: 'minRateAtTarget', type: 'int256' },
          { name: 'maxRateAtTarget', type: 'int256' },
          { name: 'maxBorrowRate', type: 'uint256' },
        ],
      },
    ],
  },
] as const;

export const LEND_LINEAR_KINK_IRM_ABI = [
  {
    type: 'function',
    name: 'marketKinkParams',
    stateMutability: 'view',
    inputs: [{ name: 'id', type: 'bytes32' }],
    outputs: [
      { name: 'optimalUtilization', type: 'uint64' },
      { name: 'baseRate', type: 'uint64' },
      { name: 'slope1', type: 'uint64' },
      { name: 'slope2', type: 'uint64' },
    ],
  },
] as const;
