import { stagesDispatch } from 'shared/test-utils/tx-stages-test-utils';

import { USD_VAULT_WITHDRAW_TOKEN_SYMBOLS } from '../../../consts';
import { claimAllModalStages } from '../claim-all-modal-stages';

import type { TokenClaim } from '../../claim-all-utils';

const USDC = USD_VAULT_WITHDRAW_TOKEN_SYMBOLS.usdc;
const USDT = USD_VAULT_WITHDRAW_TOKEN_SYMBOLS.usdt;

const claim = (
  token: TokenClaim['token'],
  status: TokenClaim['status'],
): TokenClaim => ({ token, status, amount: 10n ** 6n });

const showResult = (claims: TokenClaim[], options?: { callId?: string }) => {
  const { shown, dispatch } = stagesDispatch();
  claimAllModalStages({ dispatch, chainId: 1 }).result(claims, options);
  return shown[0] as { type: string; title: string; bottomCTA?: unknown };
};

describe('claimAllModalStages.result', () => {
  it('is a success when every token was claimed', () => {
    const result = showResult([claim(USDC, 'claimed'), claim(USDT, 'claimed')]);

    expect(result).toMatchObject({ type: 'success', title: 'Claim complete' });
  });

  it('is an error when only some tokens were claimed', () => {
    const result = showResult([claim(USDC, 'claimed'), claim(USDT, 'failed')]);

    expect(result).toMatchObject({
      type: 'error',
      title: 'Some withdrawals have been claimed',
    });
  });

  it('is an error when no token was claimed', () => {
    const result = showResult([
      claim(USDC, 'rejected'),
      claim(USDT, 'not-started'),
    ]);

    expect(result).toMatchObject({
      type: 'error',
      title: 'Withdrawals have not been claimed',
    });
  });

  it('links the AA batch only when a token was not claimed', () => {
    const partial = showResult(
      [claim(USDC, 'claimed'), claim(USDT, 'failed')],
      { callId: '0xcall' },
    );
    const complete = showResult(
      [claim(USDC, 'claimed'), claim(USDT, 'claimed')],
      { callId: '0xcall' },
    );

    expect(partial.bottomCTA).toBeTruthy();
    expect(complete.bottomCTA).toBeFalsy();
  });
});

describe('claimAllModalStages', () => {
  it('shows the step text, or the default one, while it signs and waits', () => {
    const { shown, dispatch } = stagesDispatch();
    const stages = claimAllModalStages({ dispatch, chainId: 1 });
    const claims = [claim(USDC, 'not-started')];
    stages.sign(claims);
    stages.sign(claims, 'Claim USDC (1/2)');
    stages.pending(claims, undefined, false, 'Claim USDC (1/2)');

    expect(shown).toMatchObject([
      { type: 'loading', description: 'Proceed in your wallet' },
      { type: 'loading', description: 'Claim USDC (1/2)' },
      { type: 'loading', title: 'Claiming in progress' },
    ]);
  });

  it('shows a multisig proposal as a success', () => {
    const { shown, dispatch } = stagesDispatch();
    claimAllModalStages({ dispatch, chainId: 1 }).multisig();

    expect(shown).toMatchObject([{ type: 'success', title: 'Claim proposed' }]);
  });
});
