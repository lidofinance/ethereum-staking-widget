import { vaultTxAmount } from 'modules/mellow-meta-vaults/hooks/deposit-modal-stages';
import {
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';
import { TOKENS } from 'consts/tokens';

export const STG_WITHDRAW_CLAIM_STEP = 'claim';

type STGWithdrawClaimModalStagesArgs = Pick<
  TxFlowModalStagesArgs<unknown>,
  'dispatch' | 'chainId' | 'retry'
> & {
  /** the wstETH the claim gives */
  amount: bigint;
};

/** the stages of one claim or a claim of all the ready requests */
export const stgWithdrawClaimModalStages = ({
  amount,
  ...args
}: STGWithdrawClaimModalStagesArgs) => {
  const amountLine = vaultTxAmount(amount, TOKENS.wsteth);
  return txFlowModalStages({
    ...txOutcomeTexts('Claim', amountLine),
    ...args,
    steps: {
      [STG_WITHDRAW_CLAIM_STEP]: txStepTexts(
        { sign: 'You are claiming', pending: 'Claiming in progress' },
        amountLine,
      ),
    },
    success: { title: 'Claim complete', subTitle: amountLine },
  });
};
