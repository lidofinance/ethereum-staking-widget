import type { RewardsEvent } from './backend';

/** an event as the table shows it: amounts signed by direction */
export type RewardsRow = {
  key: string;
  /** e.g. "Reward", "Transfer out" */
  label: string;
  /** unix seconds */
  blockTime: number;
  /** wei; negative when stETH left the address */
  change: bigint;
  /** the change in the chosen currency, signed alike; null without a price */
  currencyChange: number | null;
  /** percent, rewards only */
  apr: number | null;
  /** wei, after the event */
  balance: bigint;
};

const TYPE_LABELS: Record<RewardsEvent['type'], string> = {
  reward: 'Reward',
  staking: 'Staking',
  transfer: 'Transfer',
  withdrawal: 'Withdrawal',
};

/**
 * A transfer out or a withdrawal request, maybe sent unsigned; a reward
 * carries its own sign (a negative rebase is negative already)
 */
const isOutflow = (event: RewardsEvent) =>
  event.type !== 'reward' &&
  (event.direction === 'out' || event.type === 'withdrawal');

export const toRewardsRow = (event: RewardsEvent): RewardsRow => {
  const change = BigInt(event.change);
  const isOut = isOutflow(event);
  const fiat = event.currencyChange ? Number(event.currencyChange) : null;
  return {
    // a log is unique within its block; a self-transfer may come as both
    // sides of one log
    key: `${event.blockTime}-${event.logIndex}-${event.type}-${
      event.type === 'reward' ? '' : event.direction
    }`,
    label:
      event.type === 'transfer'
        ? `Transfer ${event.direction}`
        : TYPE_LABELS[event.type],
    blockTime: Number(event.blockTime),
    change: isOut && change > 0n ? -change : change,
    currencyChange: fiat !== null && isOut ? -Math.abs(fiat) : fiat,
    apr:
      event.type === 'reward' && event.apr !== null ? Number(event.apr) : null,
    balance: BigInt(event.balance),
  };
};
