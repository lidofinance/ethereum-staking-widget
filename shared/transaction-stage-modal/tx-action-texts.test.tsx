import { txOutcomeTexts, txStepTexts } from './tx-action-texts';

const amountLine = <span>1 ETH</span>;

describe('txStepTexts', () => {
  it('uses the supplied titles and amount for the sign and pending stages', () => {
    expect(
      txStepTexts(
        { sign: 'Confirm deposit', pending: 'Deposit in progress' },
        amountLine,
      ),
    ).toStrictEqual({
      sign: {
        title: 'Confirm deposit',
        subTitle: amountLine,
        description: 'Proceed in your wallet',
      },
      pending: {
        title: 'Deposit in progress',
        subTitle: amountLine,
        description: 'Awaiting block confirmation',
      },
    });
  });

  it('supports steps without an amount line', () => {
    const { sign, pending } = txStepTexts({
      sign: 'Confirm cancellation',
      pending: 'Cancellation in progress',
    });

    expect(sign.subTitle).toBeUndefined();
    expect(pending.subTitle).toBeUndefined();
  });
});

describe('txOutcomeTexts', () => {
  it('uses the action name in all outcomes and omits the amount from rejection', () => {
    expect(txOutcomeTexts('Claim', amountLine)).toStrictEqual({
      multisig: {
        title: 'Claim proposed',
        subTitle: amountLine,
        description: 'Confirm the transaction in your multisig wallet',
      },
      failure: { title: 'Claim failed', subTitle: amountLine },
      rejected: { title: 'Claim rejected' },
    });
  });

  it('supports actions without an amount line', () => {
    const { multisig, failure } = txOutcomeTexts('Withdrawal request');

    expect(multisig.subTitle).toBeUndefined();
    expect(failure.subTitle).toBeUndefined();
  });
});
