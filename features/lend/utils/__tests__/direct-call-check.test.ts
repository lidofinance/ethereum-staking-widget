import { TxWouldRevertError } from 'modules/web3';

import { assertDirectCallPasses } from '../direct-call-check';

import type { PublicClient } from 'viem';

const ACCOUNT = '0x1111111111111111111111111111111111111111';
const call = {
  to: '0x2222222222222222222222222222222222222222',
  data: '0x',
  value: 0n,
} as const;

const check = (
  callResult: () => Promise<unknown>,
  phase: 'beforeSteps' | 'beforeCall',
) =>
  assertDirectCallPasses({
    publicClient: { call: callResult } as unknown as PublicClient,
    account: ACCOUNT,
    call,
    phase,
  });
const noAnswer = () => Promise.reject(new Error('network is down'));

describe('assertDirectCallPasses', () => {
  it('lets a call that passes through', async () => {
    await expect(
      check(async () => ({}), 'beforeSteps'),
    ).resolves.toBeUndefined();
  });

  it('stops before the steps when the node does not answer', async () => {
    await expect(check(noAnswer, 'beforeSteps')).rejects.toBeInstanceOf(
      TxWouldRevertError,
    );
  });

  it('goes on before the call when the node does not answer', async () => {
    await expect(check(noAnswer, 'beforeCall')).resolves.toBeUndefined();
  });
});
