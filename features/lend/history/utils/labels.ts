import { LOCALE } from 'config/groups/locale';
import { DAY_SECONDS, HOUR_SECONDS, MONTH_SECONDS } from 'modules/lend';

const MS_PER_SECOND = 1000;

const toDate = (seconds: number) => new Date(seconds * MS_PER_SECOND);

const formatTime = (date: Date) =>
  date.toLocaleTimeString(LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

const formatDay = (date: Date, timeZone?: string) =>
  date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', timeZone });

const formatDayWithYear = (date: Date) =>
  date.toLocaleDateString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

const formatMonth = (date: Date) =>
  date.toLocaleDateString(LOCALE, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** day and longer buckets are UTC, so the chart names them in UTC */
export const isUtcStep = (stepSeconds: number) => stepSeconds >= DAY_SECONDS;

/** an x-axis tick: the time within a day, else the day or the month */
export const formatHistoryAxisTime = (
  seconds: number,
  stepSeconds: number,
  spanSeconds: number,
) => {
  const date = toDate(seconds);
  if (stepSeconds === MONTH_SECONDS) return formatMonth(date);
  if (stepSeconds === HOUR_SECONDS) {
    return spanSeconds <= DAY_SECONDS ? formatTime(date) : formatDay(date);
  }
  return formatDay(date, 'UTC');
};

/** the date line of the tooltip */
export const formatHistoryPointTime = (
  seconds: number,
  stepSeconds: number,
) => {
  const date = toDate(seconds);
  if (stepSeconds === MONTH_SECONDS) return formatMonth(date);
  if (stepSeconds === HOUR_SECONDS) {
    return `${formatDay(date)}, ${formatTime(date)}`;
  }
  return formatDayWithYear(date);
};
