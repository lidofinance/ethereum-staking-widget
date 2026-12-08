import { LOCALE } from 'config/groups/locale';
import { unixTimestampToMs } from './unix-timestamp-to-ms';

const DATE_PARTS = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/**
 * "8 Sep 2026", in the user's time zone. Built from parts: locales order
 * them differently ("Sep 8, 2026") or spell the month otherwise ("Sept")
 */
export const formatBlockchainTimestamp = (timestamp: bigint | number) => {
  const parts = DATE_PARTS.formatToParts(unixTimestampToMs(timestamp));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} ${part('year')}`;
};
