import type { RewardsEvent } from './backend';
import { toRewardsRow } from './rows';

const BASE = {
  balance: '1000',
  currencyChange: '1.5',
  blockTime: '1791202931',
  logIndex: '54',
};

const reward = (change: string, currencyChange = '1.5'): RewardsEvent => ({
  ...BASE,
  currencyChange,
  type: 'reward',
  change,
  apr: '3.39',
});

const transfer = (
  type: 'staking' | 'transfer' | 'withdrawal',
  direction: 'in' | 'out',
  change: string,
): RewardsEvent => ({
  ...BASE,
  type,
  direction,
  change,
  transactionHash: `0x${'1'.repeat(64)}`,
});

describe('toRewardsRow', () => {
  it('keeps a reward sign, a negative rebase included', () => {
    expect(toRewardsRow(reward('5')).change).toBe(5n);
    expect(toRewardsRow(reward('-5')).change).toBe(-5n);
  });

  it('makes what left the address negative, in stETH and in fiat', () => {
    const out = toRewardsRow(transfer('transfer', 'out', '5'));
    expect(out.change).toBe(-5n);
    expect(out.currencyChange).toBe(-1.5);
    expect(toRewardsRow(transfer('withdrawal', 'out', '5')).change).toBe(-5n);
    // already signed: not flipped back
    expect(toRewardsRow(transfer('transfer', 'out', '-5')).change).toBe(-5n);
  });

  it('keeps what came in positive', () => {
    const stake = toRewardsRow(transfer('staking', 'in', '5'));
    expect(stake.change).toBe(5n);
    expect(stake.currencyChange).toBe(1.5);
  });

  it('labels transfers with their direction', () => {
    expect(toRewardsRow(reward('1')).label).toBe('Reward');
    expect(toRewardsRow(transfer('transfer', 'out', '1')).label).toBe(
      'Transfer out',
    );
    expect(toRewardsRow(transfer('withdrawal', 'out', '1')).label).toBe(
      'Withdrawal',
    );
  });

  it('has no fiat without a price, and APR for rewards only', () => {
    expect(toRewardsRow(reward('5', '')).currencyChange).toBeNull();
    expect(toRewardsRow(reward('5')).apr).toBe(3.39);
    expect(toRewardsRow(transfer('staking', 'in', '5')).apr).toBeNull();
  });
});
