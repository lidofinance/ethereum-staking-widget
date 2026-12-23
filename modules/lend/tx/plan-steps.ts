import {
  BaseError,
  ContractFunctionRevertedError,
  ExecutionRevertedError,
  encodeFunctionData,
  erc20Abi,
} from 'viem';

import { LEND_CORE_ABI } from '../abi';
import { findLendRevertReason, getLendRevertMessage } from './revert-reason';

import type { Address, PublicClient } from 'viem';
import type { TxStep } from 'modules/web3';
import type { LendCall, LendTokenApproval, LendTxPlan } from './actions';

const APPROVE_STEP_PREFIX = 'approve';

/** the steps a plan can have; an approval step also carries its index */
export const LEND_PLAN_STEP = {
  authorize: 'authorize',
  submit: 'submit',
} as const;

export const getLendApproveStepId = (approvalIndex: number) =>
  `${APPROVE_STEP_PREFIX}:${approvalIndex}`;

/** what of a plan the account still lacks on-chain */
export type LendPlanPrerequisites = {
  // by the index of the approval in the plan
  missingApprovals: { approvalIndex: number; approval: LendTokenApproval }[];
  needsAuthorization: boolean;
};

type ReadPrerequisitesArgs = {
  publicClient: PublicClient;
  account: Address;
  plan: LendTxPlan;
};

/**
 * Reads the allowances and the authorization the plan names. A step is sent
 * only for what is missing, so a retry after a confirmed approval does not
 * approve again.
 */
export const readLendPlanPrerequisites = async ({
  publicClient,
  account,
  plan,
}: ReadPrerequisitesArgs): Promise<LendPlanPrerequisites> => {
  const { approvals, authorization } = plan;
  const [allowances, isAuthorized] = await Promise.all([
    Promise.all(
      approvals.map(({ token, spender }) =>
        publicClient.readContract({
          address: token,
          abi: erc20Abi,
          functionName: 'allowance',
          args: [account, spender],
        }),
      ),
    ),
    authorization
      ? publicClient.readContract({
          address: authorization.core,
          abi: LEND_CORE_ABI,
          functionName: 'isAuthorized',
          args: [account, authorization.operator],
        })
      : true,
  ]);

  return {
    missingApprovals: approvals
      .map((approval, approvalIndex) => ({ approval, approvalIndex }))
      .filter(
        ({ approval, approvalIndex }) =>
          allowances[approvalIndex] < approval.amount,
      ),
    needsAuthorization: !isAuthorized,
  };
};

/** approvals first, then the authorization, then the call of the plan */
export const buildLendPlanSteps = (
  { authorization, call }: LendTxPlan,
  { missingApprovals, needsAuthorization }: LendPlanPrerequisites,
): TxStep[] => {
  const steps: TxStep[] = missingApprovals.map(
    ({ approval, approvalIndex }) => ({
      stepId: getLendApproveStepId(approvalIndex),
      to: approval.token,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [approval.spender, approval.amount],
      }),
    }),
  );
  if (authorization && needsAuthorization) {
    steps.push({
      stepId: LEND_PLAN_STEP.authorize,
      to: authorization.core,
      data: encodeFunctionData({
        abi: LEND_CORE_ABI,
        functionName: 'setAuthorization',
        args: [authorization.operator, true],
      }),
    });
  }
  steps.push({ stepId: LEND_PLAN_STEP.submit, ...call });
  return steps;
};

const UNKNOWN_REVERT_MESSAGE = 'Transaction would fail';

// the node ran the call and it reverted, whatever it says about the reason
const isExecutionRevert = (error: unknown) =>
  error instanceof BaseError &&
  !!error.walk(
    (cause) =>
      cause instanceof ExecutionRevertedError ||
      cause instanceof ContractFunctionRevertedError,
  );

type FindCallRevertArgs = {
  publicClient: PublicClient;
  account: Address;
  call: LendCall;
  /** names the token in a balance or allowance message */
  tokenSymbol?: string;
};

/**
 * Runs the call as the account at the latest block. Returns the text for the
 * user when the call reverts, and nothing when it passes or the node does not
 * answer: the wallet still estimates the transaction itself.
 */
export const findLendCallRevertMessage = async ({
  publicClient,
  account,
  call,
  tokenSymbol,
}: FindCallRevertArgs) => {
  try {
    await publicClient.call({ account, ...call });
  } catch (error) {
    const reason = findLendRevertReason(error);
    if (reason) return getLendRevertMessage(reason, tokenSymbol);
    return isExecutionRevert(error) ? UNKNOWN_REVERT_MESSAGE : undefined;
  }
};
