import { parseEther } from 'viem';

import { amountSchema } from 'shared/validation';

import { errorTexts } from '../error-texts';
import {
  stakeLimitChecks,
  withinStakeLimit,
  type StakeLimitInfo,
} from './stake-limit';

// the first failing check's message; an empty amount passes the per-amount ones
const firstIssue = (
  checks: Parameters<typeof amountSchema>,
  amount: bigint | null,
) => {
  const result = amountSchema(...checks).safeParse(amount ?? 0n);
  return result.success ? undefined : result.error.issues[0]?.message;
};

// asserts which check fires, through errorTexts: the wording can change
const stake = errorTexts.stake.form;

const ONE = parseEther('1');

const firstMessage = (
  schema: ReturnType<typeof amountSchema>,
  value: bigint,
) => {
  const result = schema.safeParse(value);
  return result.success ? null : result.error.issues[0]?.message;
};

describe('withinStakeLimit', () => {
  it('reports the limit reached first, then the limit', () => {
    expect(
      firstMessage(
        amountSchema(withinStakeLimit({ currentStakeLimit: 0n }, 'ETH')),
        ONE,
      ),
    ).toBe(stake.stakeLimitReached());
    expect(
      firstMessage(
        amountSchema(withinStakeLimit({ currentStakeLimit: ONE }, 'WETH')),
        2n * ONE,
      ),
    ).toBe(stake.stakeLimitExceeded(ONE, 'WETH'));
  });

  it('lets the current limit itself through', () => {
    const schema = amountSchema(
      withinStakeLimit({ currentStakeLimit: ONE }, 'ETH'),
    );
    expect(firstMessage(schema, ONE)).toBeNull();
    expect(firstMessage(schema, ONE + 1n)).toBe(
      stake.stakeLimitExceeded(ONE, 'ETH'),
    );
  });
});

describe('stakeLimitChecks as schema issues', () => {
  const pair = { tokenIn: { token: 'eth', chainId: 1 } } as const;
  const limit = (currentStakeLimit: bigint): StakeLimitInfo => ({
    isStakingPaused: false,
    isStakingLimitSet: true,
    currentStakeLimit,
    maxStakeLimit: 100n * ONE,
  });
  const issue = (current: bigint, amount: bigint | null) =>
    firstIssue(stakeLimitChecks(limit(current), pair), amount);

  it('says the limit is reached, whatever the amount', () => {
    expect(issue(0n, null)).toBe(stake.stakeLimitReached());
  });

  it('says an amount over the limit exceeds it', () => {
    expect(issue(50n * ONE, 51n * ONE)).toBe(
      stake.stakeLimitExceeded(50n * ONE, 'ETH'),
    );
  });

  it('says nothing within the limit or without an amount', () => {
    expect(issue(50n * ONE, 50n * ONE)).toBeUndefined();
    expect(issue(50n * ONE, null)).toBeUndefined();
  });
});
