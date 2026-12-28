import {
  createPublicClient,
  custom,
  encodeAbiParameters,
  isAddressEqual,
  toFunctionSelector,
  type Address,
  type Hex,
} from 'viem';
import invariant from 'tiny-invariant';

import { LEND_DEPLOYMENTS } from '../deployments';
import { readLendCollateralWallet } from '../reads/collateral-wallet';

const ACCOUNT: Address = '0x1111111111111111111111111111111111111111';
const BLOCK_NUMBER = 42n;

const deployment = LEND_DEPLOYMENTS['hoodi-testnet'];
const ethMarket = deployment.markets.find(({ id }) => id === 'eth');
const usdcMarket = deployment.markets.find(({ id }) => id !== 'eth');
invariant(ethMarket && usdcMarket, 'the deployment has both kinds of market');
invariant(deployment.bundler, 'the deployment has a bundler');
const { bundler } = deployment;

const encodeWord = (value: bigint) =>
  encodeAbiParameters([{ type: 'uint256' }], [value]);
const BALANCE_SELECTOR = toFunctionSelector('balanceOf(address)');
const INSTANT_SELECTOR = toFunctionSelector('hasInstantActivation(address)');
const RATE_SELECTOR = toFunctionSelector('getStETHByWstETH(uint256)');

type Call = { to: Address; data: Hex };
// `to` narrows a failure to one contract: several share a selector
type Failure = { start: string; to?: Address };

const createClient = (market = ethMarket, failures: Failure[] = []) => {
  // every answer is distinct, so a swapped field shows
  const answers: [Address, string, bigint][] = [
    [market.collateralToken, BALANCE_SELECTOR, 2n],
    [market.controller, INSTANT_SELECTOR, 1n],
    [bundler.stEth, BALANCE_SELECTOR, 11n],
    [bundler.wstEth, toFunctionSelector('getWstETHByStETH(uint256)'), 13n],
    [bundler.wstEth, RATE_SELECTOR, 14n],
  ];
  const isFailing = (to: Address | undefined, data: string) =>
    failures.some(
      (failure) =>
        data.startsWith(failure.start) &&
        (!failure.to || (!!to && isAddressEqual(failure.to, to))),
    );
  const request = vi.fn(async ({ method, params }) => {
    if (method === 'eth_getBalance') {
      if (isFailing(undefined, 'native')) throw new Error('call failed');
      return '0x64';
    }
    if (method !== 'eth_call') throw new Error(`unexpected ${method}`);
    const [{ to, data }] = params as [Call];
    if (isFailing(to, data)) throw new Error('call failed');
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
  const read = (readDeployment = deployment) =>
    readLendCollateralWallet({
      publicClient,
      deployment: readDeployment,
      market,
      account: ACCOUNT,
      blockNumber: BLOCK_NUMBER,
    });
  return { read, request };
};

describe('readLendCollateralWallet', () => {
  it('reads the balances, the stETH side and the instant activation', async () => {
    expect(await createClient().read()).toEqual({
      blockNumber: BLOCK_NUMBER,
      balances: { native: 100n, collateralToken: 2n },
      hasInstantActivation: true,
      stEth: {
        balance: 11n,
        rate: { wstEthPerStEth: 13n, stEthPerWstEth: 14n },
      },
    });
  });

  it('reads no stETH for a market with another collateral', async () => {
    const { read, request } = createClient(usdcMarket);

    expect((await read()).stEth).toBeUndefined();
    // the ETH balance, the collateral balance and the instant activation
    expect(request).toHaveBeenCalledTimes(3);
  });

  it('reads no stETH when the bundler does not act on this core', async () => {
    const wallet = await createClient().read({
      ...deployment,
      bundler: { ...bundler, coreActions: false },
    });

    expect(wallet.stEth).toBeUndefined();
  });

  it('drops the whole stETH side when its rate cannot be read', async () => {
    const wallet = await createClient(ethMarket, [
      { start: RATE_SELECTOR },
    ]).read();

    expect(wallet.stEth).toBeUndefined();
    expect(wallet.balances.collateralToken).toBe(2n);
  });

  it('takes no instant activation when the controller does not answer', async () => {
    const wallet = await createClient(ethMarket, [
      { start: INSTANT_SELECTOR },
    ]).read();

    expect(wallet.hasInstantActivation).toBe(false);
  });

  it('keeps one balance when the other cannot be read', async () => {
    const wallet = await createClient(ethMarket, [
      { start: BALANCE_SELECTOR, to: ethMarket.collateralToken },
    ]).read();

    expect(wallet.balances).toEqual({
      native: 100n,
      collateralToken: undefined,
    });
  });

  it('fails as a whole when neither balance can be read', async () => {
    await expect(
      createClient(ethMarket, [
        { start: 'native' },
        { start: BALANCE_SELECTOR, to: ethMarket.collateralToken },
      ]).read(),
    ).rejects.toThrow();
  });
});
