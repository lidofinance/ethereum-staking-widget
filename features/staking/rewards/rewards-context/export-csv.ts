import { formatEther } from 'viem';

import type { RewardsEvent } from './backend';
import type { Currency } from './currencies';

// one row per event; the columns are the export's format, keep them stable
const toRow = (event: RewardsEvent, currency: Currency) => ({
  date: new Date(Number(event.blockTime) * 1000).toISOString(),
  type: event.type,
  direction: event.type === 'reward' ? '' : event.direction,
  change: formatEther(BigInt(event.change)),
  change_wei: event.change,
  [`change_${currency.code}`]: event.currencyChange,
  apr: event.type === 'reward' ? (event.apr ?? '') : '',
  balance: formatEther(BigInt(event.balance)),
  balance_wei: event.balance,
});

const toCsv = (rows: Record<string, string>[]) => {
  const [first] = rows;
  if (!first) return '';
  const header = Object.keys(first).join(',');
  return [header, ...rows.map((row) => Object.values(row).join(','))].join(
    '\n',
  );
};

export const downloadRewardsCsv = (
  events: readonly RewardsEvent[],
  currency: Currency,
) => {
  if (events.length === 0) return;
  const csv = toCsv(events.map((event) => toRow(event, currency)));
  const url = URL.createObjectURL(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Lido Rewards.csv';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // some browsers read the blob after click() returns: revoke it later
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
