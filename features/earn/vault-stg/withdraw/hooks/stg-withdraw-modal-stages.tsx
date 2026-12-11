import { vaultTxAmount } from 'modules/mellow-meta-vaults/hooks/deposit-modal-stages';
import {
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';
import { TOKENS, TOKEN_SYMBOLS } from 'consts/tokens';

export const STG_WITHDRAW_STEP = 'redeem';

type STGWithdrawModalStagesArgs = Pick<
  TxFlowModalStagesArgs<unknown>,
  'dispatch' | 'chainId' | 'retry'
> & {
  /** the wstETH the request is worth; read in the flow's prepare */
  getAssets: () => bigint;
};

export const stgWithdrawModalStages = ({
  getAssets,
  ...args
}: STGWithdrawModalStagesArgs) => {
  const amountLine = () => vaultTxAmount(getAssets(), TOKENS.wsteth);
  return txFlowModalStages({
    // a failure can come before the amount is read
    ...txOutcomeTexts('Withdrawal request'),
    ...args,
    steps: {
      // the stages read the amount when they show, after prepare
      get [STG_WITHDRAW_STEP]() {
        return txStepTexts(
          {
            sign: 'You are requesting withdrawal',
            pending: 'Sending withdrawal request',
          },
          amountLine(),
        );
      },
    },
    success: () => ({
      title: 'Withdrawal request has been sent',
      subTitle: amountLine(),
      description: `Your ${TOKEN_SYMBOLS.wsteth} will be ready to claim shortly`,
    }),
  });
};
