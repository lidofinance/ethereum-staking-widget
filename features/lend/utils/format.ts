import { LOCALE } from 'config/groups/locale';
import { WAD } from 'modules/lend';
import { formatPercent } from 'shared/formatters';
import { getShortenedNumber } from 'shared/formatters/utils';

/** what the Lend pages show for a value that is not read */
export const LEND_DATA_UNAVAILABLE = '—';

const PERCENT_FRACTION_DIGITS = 2;
// a live rate below the last shown digit must not read as zero
const SMALLEST_SHOWN_PERCENT = 10 ** -PERCENT_FRACTION_DIGITS;
// a dust-sized debt pushes the factor into the billions
const COMPACT_HEALTH_FACTOR_HUNDREDTHS = 100_000n;

/** a percent with two digits after the point; `<0.01%` below that */
export const formatPlainPercent = (percent: number | undefined) => {
  if (percent === undefined || !Number.isFinite(percent))
    return LEND_DATA_UNAVAILABLE;
  if (percent !== 0 && Math.abs(percent) < SMALLEST_SHOWN_PERCENT)
    return `${percent < 0 ? '>-' : '<'}${SMALLEST_SHOWN_PERCENT}%`;
  return formatPercent(percent, 'percent', PERCENT_FRACTION_DIGITS);
};

/** an APY; a zero APY shows the dash */
export const formatRatePercent = (percent: number | undefined) =>
  percent === 0 ? LEND_DATA_UNAVAILABLE : formatPlainPercent(percent);

/** a WAD ratio as a percent number, floored to two digits */
const wadToPercent = (wad: bigint) => Number((wad * 10_000n) / WAD) / 100;

/** a WAD ratio as a percent without trailing zeros: `95.5%` */
export const formatWadPercent = (wad: bigint | undefined) =>
  formatPlainPercent(wad === undefined ? undefined : wadToPercent(wad)).replace(
    /(\.\d*?)0+%$/,
    '$1%',
  );

export const formatHealthFactor = (
  debt: bigint | undefined,
  healthFactorHundredths: bigint | undefined,
) => {
  if (debt === 0n) return '∞';
  if (healthFactorHundredths === undefined) return LEND_DATA_UNAVAILABLE;
  const healthFactor = Number(healthFactorHundredths) / 100;
  return healthFactorHundredths >= COMPACT_HEALTH_FACTOR_HUNDREDTHS
    ? getShortenedNumber(healthFactor, LEND_DATA_UNAVAILABLE)
    : healthFactor.toFixed(2);
};

/** a day with its year in UTC: `Dec 5, 2026` */
export const formatUtcDay = (date: Date) =>
  date.toLocaleDateString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
