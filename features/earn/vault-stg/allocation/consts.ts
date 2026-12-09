import { ALLOCATION_PROTOCOL_ICONS as ICONS } from 'features/earn/shared/vault-allocation/protocol-icon';

import type { FC } from 'react';
import type { AllocationItem as AllocationPosition } from 'features/earn/shared/vault-allocation/types';

export type AllocationProtocolId =
  (typeof ALLOCATION_PROTOCOL_IDS_KNOWN)[number];

export const ALLOCATION_PROTOCOL_IDS_KNOWN = [
  'aave-wsteth-weth',
  'aave-wsteth-usd',
  'aave-rseth-weth',
  'aave-ethena',
  'spark-wsteth-weth',
  'fluid-resolv-usdt',
  'aave-plasma-syrup-usdt-usdt0',
] as const;

export const ALLOCATION_ICONS_BY_ID: {
  [key in AllocationProtocolId]: FC;
} = {
  'aave-wsteth-weth': ICONS.aave,
  'aave-wsteth-usd': ICONS.aave,
  'aave-rseth-weth': ICONS.aave,
  'aave-ethena': ICONS.aave,
  'spark-wsteth-weth': ICONS.spark,
  'fluid-resolv-usdt': ICONS.fluid,
  'aave-plasma-syrup-usdt-usdt0': ICONS.aave,
};

export const ALLOCATION_PENDING_ID = 'pending-deposits';

// Assets which are not allocated yet
export const ALLOCATION_TOKEN_IDS_AVAILABLE = ['eth', 'weth', 'wsteth'];

export const ALLOCATION_ITEM_DEFAULT: AllocationPosition = {
  allocation: 0,
  chain: 'other',
  protocol: 'Other allocation',
  tvlUSD: 0,
  tvlETH: 0n,
};
