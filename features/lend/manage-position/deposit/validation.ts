import { z } from 'zod';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { asToken } from 'utils/as-token';
import {
  buildFormValidationResolver,
  dataUnavailableResult,
} from 'shared/hook-form';
import {
  amountSchema,
  atMost,
  parseOrThrow,
  requiredAmount,
  spendChecks,
  validAmount,
  ValidationError,
  walletNotConnectedResult,
  type AmountCheck,
} from 'shared/validation';

import type {
  LendDepositFormData,
  LendDepositFormValidatedValues,
  LendDepositFormValues,
  LendDepositValidationContext,
} from './types';

const FORM_NAME = 'LendDepositForm';

export const SUPPLY_CAP_REACHED = 'Supply cap reached';
export const BAD_DEBT_NOT_ACCEPTED = 'Confirm that you understand the risk';

const { eth, weth, usdc } = TOKEN_SYMBOLS;

/** the checks of an amount, in the order their errors matter */
const getLendDepositAmountChecks = (
  {
    chainId,
    etherBalance,
    maxDeposit,
    getGasCost,
    isSmartAccount,
  }: LendDepositFormData,
  { token }: Pick<LendDepositFormValidatedValues, 'token'>,
  balance: bigint,
): AmountCheck[] => [
  validAmount(token),
  // The supply cap goes first: over it, the balance is not the reason.
  // Max stops lower, at the room that leaves space for interest, so an amount
  // from Max stays valid while the form is open. An unread limit does not
  // block: the dry run before the send still checks it.
  ...(maxDeposit === undefined ? [] : [atMost(maxDeposit, SUPPLY_CAP_REACHED)]),
  // ETH keeps the gas cost; another token needs ETH for it
  spendChecks({
    tokenIn: { token: asToken(token), chainId },
    balance,
    etherBalance: etherBalance ?? 0n,
    // an unpriced transaction keeps no reserve: the wallet prices it again
    gasCost: getGasCost(token) ?? 0n,
    // an unread ETH balance is not checked for gas either
    isSmartAccount: isSmartAccount || etherBalance === undefined,
  }),
];

export const lendDepositFormResolver = buildFormValidationResolver<
  LendDepositFormValues,
  LendDepositValidationContext,
  LendDepositFormValidatedValues
>({
  formName: FORM_NAME,
  fallbackField: 'amount',
  schema: z.object({
    amount: requiredAmount(),
    token: z.enum([eth, weth, usdc]),
    isBadDebtAccepted: z.boolean(),
  }),
  afterSchema: async (validated, { readData }) => {
    if (!readData) return walletNotConnectedResult('amount');
    let data: LendDepositFormData;
    try {
      data = await readData();
    } catch (error) {
      console.warn(`[${FORM_NAME}] form data read failed`, error);
      return dataUnavailableResult(FORM_NAME, 'amount');
    }
    // the balance the amount is spent from must be read
    const balance =
      validated.token === eth ? data.etherBalance : data.loanTokenBalance;
    if (balance === undefined)
      return dataUnavailableResult(FORM_NAME, 'amount');
    parseOrThrow(
      amountSchema(...getLendDepositAmountChecks(data, validated, balance)),
      validated.amount,
    );
    // an unread flag blocks: the lender must see the state of the market
    if (data.hasBadDebt === undefined)
      return dataUnavailableResult(FORM_NAME, 'amount');
    if (data.hasBadDebt && !validated.isBadDebtAccepted) {
      throw new ValidationError('isBadDebtAccepted', BAD_DEBT_NOT_ACCEPTED);
    }
  },
});
