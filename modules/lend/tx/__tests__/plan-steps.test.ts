import {
  createPublicClient,
  custom,
  decodeFunctionData,
  encodeAbiParameters,
  encodeErrorResult,
  erc20Abi,
  isAddressEqual,
  ExecutionRevertedError,
  RpcRequestError,
  type Address,
  type Hex,
} from 'viem';

import { LEND_CORE_ABI } from '../../abi';
import { LEND_ERRORS_ABI } from '../../abi/errors';
import {
  LEND_PLAN_STEP,
  buildLendPlanSteps,
  dryRunLendCall,
  findLendCallRevertMessage,
  getLendApproveStepId,
  readLendPlanPrerequisites,
} from '../plan-steps';

import type { LendTxPlan } from '../actions';

const ACCOUNT: Address = '0x1111111111111111111111111111111111111111';
const LOAN_TOKEN: Address = '0x2222222222222222222222222222222222222222';
const SHARE_TOKEN: Address = '0x3333333333333333333333333333333333333333';
const SPENDER: Address = '0x4444444444444444444444444444444444444444';
const CORE: Address = '0x5555555555555555555555555555555555555555';
const TARGET: Address = '0x6666666666666666666666666666666666666666';

const plan: LendTxPlan = {
  approvals: [
    { token: LOAN_TOKEN, spender: SPENDER, amount: 100n },
    { token: SHARE_TOKEN, spender: SPENDER, amount: 50n },
  ],
  authorization: { core: CORE, operator: SPENDER },
  call: { to: TARGET, data: '0xabcdef', value: 7n },
};

const encodeWord = (value: bigint) =>
  encodeAbiParameters([{ type: 'uint256' }], [value]);

type Answers = {
  allowances?: Partial<Record<Address, bigint>>;
  isAuthorized?: boolean;
  callError?: Error;
};

const createClient = ({
  allowances = {},
  isAuthorized = false,
  callError,
}: Answers = {}) => {
  const request = vi.fn(async ({ method, params }) => {
    if (method !== 'eth_call') throw new Error(`unexpected ${method}`);
    const [{ to, data }] = params as [{ to: Address; data: Hex }];
    if (isAddressEqual(to, TARGET)) {
      if (callError) throw callError;
      return '0x';
    }
    if (isAddressEqual(to, CORE)) return encodeWord(isAuthorized ? 1n : 0n);
    const { args } = decodeFunctionData({ abi: erc20Abi, data });
    expect(args).toEqual([ACCOUNT, SPENDER]);
    return encodeWord(allowances[to] ?? 0n);
  });
  const publicClient = createPublicClient({
    transport: custom({ request }, { retryCount: 0 }),
  });
  return { publicClient, request };
};

describe('readLendPlanPrerequisites', () => {
  it('names every approval and the authorization the account lacks', async () => {
    const { publicClient } = createClient();

    expect(
      await readLendPlanPrerequisites({ publicClient, account: ACCOUNT, plan }),
    ).toEqual({
      missingApprovals: [
        { approvalIndex: 0, approval: plan.approvals[0] },
        { approvalIndex: 1, approval: plan.approvals[1] },
      ],
      needsAuthorization: true,
    });
  });

  it('skips an allowance that already covers the amount', async () => {
    const { publicClient } = createClient({
      allowances: { [LOAN_TOKEN]: 100n, [SHARE_TOKEN]: 49n },
      isAuthorized: true,
    });

    expect(
      await readLendPlanPrerequisites({ publicClient, account: ACCOUNT, plan }),
    ).toEqual({
      missingApprovals: [{ approvalIndex: 1, approval: plan.approvals[1] }],
      needsAuthorization: false,
    });
  });

  it('does not ask the core when the plan needs no authorization', async () => {
    const { publicClient, request } = createClient();
    const prerequisites = await readLendPlanPrerequisites({
      publicClient,
      account: ACCOUNT,
      plan: { ...plan, approvals: [], authorization: undefined },
    });

    expect(prerequisites).toEqual({
      missingApprovals: [],
      needsAuthorization: false,
    });
    expect(request).not.toHaveBeenCalled();
  });
});

describe('buildLendPlanSteps', () => {
  it('orders the approvals, the authorization and the call', () => {
    const steps = buildLendPlanSteps(plan, {
      missingApprovals: [
        { approvalIndex: 0, approval: plan.approvals[0] },
        { approvalIndex: 1, approval: plan.approvals[1] },
      ],
      needsAuthorization: true,
    });

    expect(steps.map(({ stepId, to }) => [stepId, to])).toEqual([
      [getLendApproveStepId(0), LOAN_TOKEN],
      [getLendApproveStepId(1), SHARE_TOKEN],
      [LEND_PLAN_STEP.authorize, CORE],
      [LEND_PLAN_STEP.submit, TARGET],
    ]);
    expect(
      decodeFunctionData({ abi: erc20Abi, data: steps[0].data ?? '0x' }),
    ).toEqual({ functionName: 'approve', args: [SPENDER, 100n] });
    expect(
      decodeFunctionData({ abi: LEND_CORE_ABI, data: steps[2].data ?? '0x' }),
    ).toEqual({ functionName: 'setAuthorization', args: [SPENDER, true] });
    // the call of the plan goes as it is, with its value
    expect(steps[3]).toEqual({ stepId: LEND_PLAN_STEP.submit, ...plan.call });
  });

  it('keeps the step id of an approval when an earlier one is not needed', () => {
    const steps = buildLendPlanSteps(plan, {
      missingApprovals: [{ approvalIndex: 1, approval: plan.approvals[1] }],
      needsAuthorization: false,
    });

    expect(steps.map(({ stepId }) => stepId)).toEqual([
      getLendApproveStepId(1),
      LEND_PLAN_STEP.submit,
    ]);
  });

  it('is the call alone when nothing is missing', () => {
    expect(
      buildLendPlanSteps(plan, {
        missingApprovals: [],
        needsAuthorization: false,
      }),
    ).toEqual([{ stepId: LEND_PLAN_STEP.submit, ...plan.call }]);
  });
});

describe('findLendCallRevertMessage', () => {
  const find = (callError?: Error) =>
    findLendCallRevertMessage({
      publicClient: createClient({ callError }).publicClient,
      account: ACCOUNT,
      call: plan.call,
      tokenSymbol: 'WETH',
    });
  const revertWith = (data: Hex) =>
    new RpcRequestError({
      body: {},
      url: 'http://rpc.test',
      error: { code: 3, message: 'execution reverted', data },
    });

  it('runs the call as the account with its value', async () => {
    const { publicClient, request } = createClient();
    await findLendCallRevertMessage({
      publicClient,
      account: ACCOUNT,
      call: plan.call,
    });

    expect(request.mock.calls[0][0].params[0]).toMatchObject({
      from: ACCOUNT,
      to: TARGET,
      data: plan.call.data,
      value: '0x7',
    });
  });

  it('has no message when the call passes', async () => {
    expect(await find()).toBeUndefined();
  });

  it('has the text of a Lend error', async () => {
    const data = encodeErrorResult({
      abi: LEND_ERRORS_ABI,
      errorName: 'SupplyCapExceeded',
      args: [100n, 101n],
    });

    expect(await find(revertWith(data))).toBe('Supply cap changed');
  });

  it('names the token of a balance or allowance revert', async () => {
    const data = encodeErrorResult({
      abi: [{ type: 'error', name: 'Error', inputs: [{ type: 'string' }] }],
      errorName: 'Error',
      args: ['ERC20: transfer amount exceeds balance'],
    });

    expect(await find(revertWith(data))).toBe(
      'Insufficient WETH balance or allowance',
    );
  });

  it('stops on a revert it cannot read', async () => {
    // the selector of no known error
    expect(await find(revertWith('0xdeadbeef'))).toBe('Transaction would fail');
    expect(await find(new ExecutionRevertedError({}))).toBe(
      'Transaction would fail',
    );
  });

  it('has no message when the node does not answer', async () => {
    expect(await find(new Error('network is down'))).toBeUndefined();
  });
});

describe('dryRunLendCall', () => {
  const dryRun = (callError?: Error) =>
    dryRunLendCall({
      publicClient: createClient({ callError }).publicClient,
      account: ACCOUNT,
      call: plan.call,
    });

  it('tells a call that passes from one that was not checked', async () => {
    expect(await dryRun()).toEqual({ status: 'passed' });
    expect(await dryRun(new Error('network is down'))).toEqual({
      status: 'unchecked',
    });
  });

  it('gives the message of a call that reverts', async () => {
    const data = encodeErrorResult({
      abi: LEND_ERRORS_ABI,
      errorName: 'SupplyCapExceeded',
      args: [100n, 101n],
    });
    const error = new RpcRequestError({
      body: {},
      url: 'http://rpc.test',
      error: { code: 3, message: 'execution reverted', data },
    });

    expect(await dryRun(error)).toEqual({
      status: 'reverted',
      message: 'Supply cap changed',
    });
  });
});
