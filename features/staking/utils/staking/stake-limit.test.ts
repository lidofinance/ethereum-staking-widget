import { parseEther } from 'viem';

import { LIMIT_LEVEL } from 'types';

import { errorTexts } from '../error-texts';
import { amountSchema } from '../validation';

import { withinStakeLimit } from './stake-limit';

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
        amountSchema(
          withinStakeLimit(
            { level: LIMIT_LEVEL.REACHED, currentStakeLimit: 0n },
            'ETH',
          ),
        ),
        ONE,
      ),
    ).toBe(stake.stakeLimitReached());
    expect(
      firstMessage(
        amountSchema(
          withinStakeLimit(
            { level: LIMIT_LEVEL.SAFE, currentStakeLimit: ONE },
            'WETH',
          ),
        ),
        2n * ONE,
      ),
    ).toBe(stake.stakeLimitExceeded(ONE, 'WETH'));
  });
});
