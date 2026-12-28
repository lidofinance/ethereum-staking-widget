import { DATA_UNAVAILABLE } from 'consts/text';

type FormatPercentProps = {
  value?: number | null;
  fallback?: string;
  decimals: 'unit' | 'percent';
  /** digits after the point; all-zero ones are dropped. 1 by default */
  fractionDigits?: number;
};

type PercentDecimals = FormatPercentProps['decimals'];

// the text FormatPercent renders, for callers that need a string
export const formatPercent = (
  value: number,
  decimals: PercentDecimals,
  fractionDigits = 1,
): string => {
  const normalized = decimals === 'unit' ? value * 100 : value;

  return `${normalized.toFixed(fractionDigits).replace(/\.0+$/, '')}%`;
};

export const FormatPercent = ({
  value,
  fallback = DATA_UNAVAILABLE,
  decimals,
  fractionDigits,
}: FormatPercentProps): React.ReactNode => {
  if (value == undefined || !Number.isFinite(value)) return fallback;

  return formatPercent(value, decimals, fractionDigits);
};
