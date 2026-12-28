import { getTokenSymbol } from 'utils/get-token-symbol';
import { getTokenDecimals } from 'utils/token-decimals';
import {
  TxAmount,
  txFlowModalStages,
  txOutcomeTexts,
  txStepTexts,
  type TransactionModalContent,
  type TxFlowModalStagesArgs,
} from 'shared/transaction-stage-modal';

/** an amount line of a stage; the token by its key or its symbol */
export const vaultTxAmount = (amount: bigint, token: string) => (
  <TxAmount
    amount={amount}
    symbol={getTokenSymbol(token)}
    decimals={getTokenDecimals(token)}
  />
);

/** the sign and pending stages of the steps a deposit can have */
export const depositStepTexts = {
  approve: (amount: bigint, token: string) =>
    txStepTexts(
      { sign: 'Confirm unlocking', pending: 'Unlocking in progress' },
      vaultTxAmount(amount, token),
    ),
  wrap: (amount: bigint, token: string) =>
    txStepTexts(
      { sign: 'Confirm wrapping', pending: 'Wrapping in progress' },
      vaultTxAmount(amount, token),
    ),
  deposit: (amount: bigint, token: string) =>
    txStepTexts(
      { sign: 'Confirm deposit', pending: 'Deposit in progress' },
      vaultTxAmount(amount, token),
    ),
};

type DepositSuccessArgs = {
  amount: bigint;
  token: string;
  /** the vault's share token */
  willReceiveToken: string;
  /** undefined when the read after the deposit failed */
  receivedShares: bigint | undefined;
  /** an async queue deposit is a request, not a balance */
  isAsyncQueue: boolean;
};

export const depositSuccessContent = ({
  amount,
  token,
  willReceiveToken,
  receivedShares,
  isAsyncQueue,
}: DepositSuccessArgs): TransactionModalContent => {
  if (isAsyncQueue)
    return {
      title: 'Deposit request has been sent',
      subTitle: vaultTxAmount(amount, token),
    };
  if (receivedShares === undefined) return { title: 'Deposit successful' };
  return {
    title: 'Your new balance',
    subTitle: vaultTxAmount(receivedShares, willReceiveToken),
    description: 'Deposit was successful',
  };
};

type DepositModalStagesArgs<TData> = Omit<
  TxFlowModalStagesArgs<TData>,
  'multisig' | 'failure' | 'rejected'
> & {
  amount: bigint;
  token: string;
};

/** the stages of a vault deposit; the flow names its steps */
export const depositModalStages = <TData,>({
  amount,
  token,
  ...args
}: DepositModalStagesArgs<TData>) =>
  txFlowModalStages<TData>({
    ...txOutcomeTexts('Deposit', vaultTxAmount(amount, token)),
    ...args,
  });
