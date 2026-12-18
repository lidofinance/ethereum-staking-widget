import { formatUnits } from 'viem';

import { compact, wadPercent } from '../format';

export const formatHealth = (
  debt: bigint | undefined,
  hundredths: bigint | undefined,
) => {
  if (debt === 0n) return '∞';
  if (hundredths === undefined) return '—';
  if (hundredths >= 100_000n)
    return compact(Number(formatUnits(hundredths, 2)));
  return (Number(hundredths) / 100).toFixed(2);
};

export const formatCurrentLtv = (ltv: bigint | undefined) => wadPercent(ltv);
