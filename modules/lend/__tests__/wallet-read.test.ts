import {
  concatHex,
  createPublicClient,
  custom,
  encodeAbiParameters,
  encodeFunctionData,
  erc20Abi,
  isAddressEqual,
  toFunctionSelector,
  type Address,
  type Hex,
} from 'viem';
import invariant from 'tiny-invariant';

import { LEND_CORE_ABI } from '../abi';
import { LEND_DEPLOYMENTS, type LendDeployment } from '../deployments';
import { STETH_RATE_SCALE } from '../math';
import { readLendWallet } from '../reads/wallet';

const ACCOUNT: Address = '0x1111111111111111111111111111111111111111';
const BLOCK_NUMBER = 42n;

const deployment = LEND_DEPLOYMENTS['hoodi-testnet'];
const ethMarket = deployment.markets.find(({ id }) => id === 'eth');
const usdcMarket = deployment.markets.find(({ id }) => id !== 'eth');
invariant(ethMarket && usdcMarket, 'the deployment has both kinds of market');
invariant(deployment.bundler, 'the deployment has a bundler');
const { bundler, core } = deployment;

const encodeWord = (value: bigint) =>
  encodeAbiParameters([{ type: 'uint256' }], [value]);
const allowanceCall = (spender: Address) =>
  encodeFunctionData({
    abi: erc20Abi,
    functionName: 'allowance',
    args: [ACCOUNT, spender],
  });
const BALANCE_SELECTOR = toFunctionSelector('balanceOf(address)');
const MAX_WITHDRAW_SELECTOR = toFunctionSelector('maxWithdraw(address)');
const MAX_REDEEM_SELECTOR = toFunctionSelector('maxRedeem(address)');
const INSTANT_ACTIVATION_SELECTOR = toFunctionSelector(
  'hasInstantActivation(address)',
);
// the rate is asked for the scale of the math, not for one token
const rateCall = (signature: string) =>
  concatHex([toFunctionSelector(signature), encodeWord(STETH_RATE_SCALE)]);

type Call = { to: Address; data: Hex };

const createClient = (market = ethMarket, failing?: string) => {
  // every answer is distinct, so a swapped field shows
  const answers: [Address, string, bigint][] = [
    [market.loanToken, BALANCE_SELECTOR, 1n],
    [market.collateralToken, BALANCE_SELECTOR, 2n],
    [market.loanToken, allowanceCall(market.vault), 3n],
    [market.loanToken, allowanceCall(core), 4n],
    [market.collateralToken, allowanceCall(core), 5n],
    [market.vault, MAX_WITHDRAW_SELECTOR, 6n],
    [market.vault, MAX_REDEEM_SELECTOR, 7n],
    [market.loanToken, allowanceCall(bundler.generalAdapter), 8n],
    [market.vault, allowanceCall(bundler.generalAdapter), 9n],
    [market.vault, allowanceCall(bundler.vaultAdapter), 10n],
    [
      core,
      encodeFunctionData({
        abi: LEND_CORE_ABI,
        functionName: 'isAuthorized',
        args: [ACCOUNT, bundler.generalAdapter],
      }),
      1n,
    ],
    [bundler.stEth, BALANCE_SELECTOR, 11n],
    [bundler.stEth, allowanceCall(bundler.generalAdapter), 12n],
    [bundler.wstEth, rateCall('getWstETHByStETH(uint256)'), 13n],
    [bundler.wstEth, rateCall('getStETHByWstETH(uint256)'), 14n],
  ];
  const blockTags = new Set<string>();
  const request = vi.fn(async ({ method, params }) => {
    if (method === 'eth_getBalance') {
      blockTags.add(params[1]);
      return '0x64';
    }
    if (method !== 'eth_call') throw new Error(`unexpected ${method}`);
    const [{ to, data }, blockTag] = params as [Call, string];
    blockTags.add(blockTag);
    if (failing && data.startsWith(failing)) throw new Error('call failed');
    if (data.startsWith(INSTANT_ACTIVATION_SELECTOR)) return encodeWord(1n);
    const answer = answers.find(
      ([address, start]) =>
        isAddressEqual(address, to) && data.startsWith(start),
    );
    if (!answer) throw new Error(`unexpected call ${to} ${data}`);
    return encodeWord(answer[2]);
  });
  const publicClient = createPublicClient({
    transport: custom({ request }, { retryCount: 0 }),
  });
  const read = (readDeployment: LendDeployment = deployment) =>
    readLendWallet({
      publicClient,
      deployment: readDeployment,
      market,
      account: ACCOUNT,
      blockNumber: BLOCK_NUMBER,
    });
  return { read, blockTags };
};

describe('readLendWallet', () => {
  it('reads balances, allowances by spender and the limits at the given block', async () => {
    const { read, blockTags } = createClient();

    expect(await read()).toEqual({
      blockNumber: BLOCK_NUMBER,
      balances: { native: 100n, loanToken: 1n, collateralToken: 2n },
      allowances: { loanToVault: 3n, loanToCore: 4n, collateralToCore: 5n },
      maxWithdraw: 6n,
      maxRedeem: 7n,
      hasInstantActivation: true,
      bundlerSide: {
        loanToAdapter: 8n,
        sharesToAdapter: 9n,
        sharesToVaultAdapter: 10n,
        isAdapterAuthorized: true,
      },
      stEth: {
        balance: 11n,
        allowanceToAdapter: 12n,
        rate: { wstEthPerStEth: 13n, stEthPerWstEth: 14n },
      },
    });
    expect([...blockTags]).toEqual(['0x2a']);
  });

  it('has no stETH part on a market with other collateral', async () => {
    const wallet = await createClient(usdcMarket).read();

    expect(wallet.stEth).toBeUndefined();
    expect(wallet.bundlerSide?.loanToAdapter).toBe(8n);
  });

  it('has no bundler part in a deployment without a bundler', async () => {
    const wallet = await createClient().read({
      ...deployment,
      bundler: undefined,
    });

    expect(wallet.bundlerSide).toBeUndefined();
    expect(wallet.stEth).toBeUndefined();
    expect(wallet.allowances.loanToVault).toBe(3n);
  });

  it('keeps the usual activation limits when the controller does not answer', async () => {
    const wallet = await createClient(
      ethMarket,
      INSTANT_ACTIVATION_SELECTOR,
    ).read();

    expect(wallet.hasInstantActivation).toBe(false);
  });

  it('keeps the balances when the vault limits or stETH cannot be read', async () => {
    const withoutLimits = await createClient(
      ethMarket,
      MAX_WITHDRAW_SELECTOR,
    ).read();
    const withoutRate = await createClient(
      ethMarket,
      toFunctionSelector('getStETHByWstETH(uint256)'),
    ).read();

    expect(withoutLimits).toMatchObject({
      maxWithdraw: undefined,
      maxRedeem: 7n,
      balances: { loanToken: 1n },
    });
    expect(withoutRate.stEth).toBeUndefined();
    expect(withoutRate.balances.collateralToken).toBe(2n);
  });

  it('fails as a whole when a balance cannot be read', async () => {
    await expect(
      createClient(ethMarket, BALANCE_SELECTOR).read(),
    ).rejects.toThrow();
  });
});
