import type { ReactElement } from 'react';

import { depositSuccessContent } from '../deposit-modal-stages';

const AMOUNT = 2n * 10n ** 18n;
const SHARES = 19n * 10n ** 17n;

const base = {
  amount: AMOUNT,
  token: 'weth',
  willReceiveToken: 'strETH',
  receivedShares: SHARES,
  isAsyncQueue: false,
};
const amountLine = (subTitle: unknown) =>
  (subTitle as ReactElement<{ amount: bigint; symbol: string }>).props;

describe('depositSuccessContent', () => {
  it('shows the deposited amount for an async queue request', () => {
    const content = depositSuccessContent({ ...base, isAsyncQueue: true });

    expect(content.title).toBe('Deposit request has been sent');
    expect(amountLine(content.subTitle).amount).toBe(AMOUNT);
  });

  it('ignores the shares for an async queue request', () => {
    const content = depositSuccessContent({
      ...base,
      isAsyncQueue: true,
      receivedShares: undefined,
    });

    expect(content.title).toBe('Deposit request has been sent');
  });

  it('shows the new balance for a sync deposit', () => {
    const content = depositSuccessContent(base);

    expect(content.title).toBe('Your new balance');
    expect(content.description).toBe('Deposit was successful');
    expect(amountLine(content.subTitle)).toMatchObject({
      amount: SHARES,
      symbol: 'strETH',
    });
  });

  it('shows no balance when the shares could not be read', () => {
    const content = depositSuccessContent({
      ...base,
      receivedShares: undefined,
    });

    expect(content).toEqual({ title: 'Deposit successful' });
  });
});
