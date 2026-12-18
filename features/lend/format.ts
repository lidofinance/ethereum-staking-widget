import { formatUnits } from 'viem';

import { WAD } from 'modules/lend/math';

export const percent = (value: number | undefined, digits = 2) => {
  if (value === undefined || !Number.isFinite(value)) return '—';
  const smallest = 10 ** -digits;
  if (value !== 0 && Math.abs(value) < smallest) {
    return `${value < 0 ? '>-' : '<'}${smallest.toFixed(digits)}%`;
  }
  return `${value.toFixed(digits)}%`;
};

export const ratePercent = (value: number | undefined) =>
  value === 0 ? '—' : percent(value);

export const shortPercent = (value: number | undefined) =>
  percent(value).replace(/\.?0+%$/, '%');

export const wadPercent = (value: bigint | undefined, fixed = false) => {
  if (value === undefined) return '—';
  const ratio = Number((value * 10_000n) / WAD) / 100;
  return fixed ? percent(ratio) : shortPercent(ratio);
};

const trim = (value: number) =>
  Number(value.toFixed(2)).toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });

export const compact = (value: number) => {
  const magnitude = Math.abs(value);
  if (magnitude >= 1e9) return `${trim(value / 1e9)}B`;
  if (magnitude >= 1e6) return `${trim(value / 1e6)}M`;
  if (magnitude >= 1e3) return `${trim(value / 1e3)}K`;
  return trim(value);
};

const fractionDigits = (integer: string) => Math.max(6 - integer.length, 0);

export const formatTokenAmount = (value: bigint, decimals: number) => {
  const sign = value < 0n ? '-' : '';
  const amount = value < 0n ? -value : value;
  const full = formatUnits(amount, decimals);
  const digits = fractionDigits(full.split('.')[0]);
  const step = 10n ** BigInt(Math.max(0, decimals - digits));
  // ERC-4626 conversions can leave even a six-decimal asset two units below a display step.
  const relative = step / 1_000_000_000n;
  const dust = step > 8n && relative < 2n ? 2n : relative;
  const displayed = ((amount + dust) / step) * step;
  const [integer, fraction = ''] = formatUnits(displayed, decimals).split('.');
  const size = fractionDigits(integer);
  const text = size ? `${integer}.${fraction.padEnd(size, '0')}` : integer;
  return {
    value: sign + (displayed === 0n && amount > 0n ? '<0.00001' : text),
    full: displayed < amount ? sign + full : undefined,
  };
};
