import {
  createPublicClient,
  custom,
  encodeAbiParameters,
  numberToHex,
  padHex,
  toFunctionSelector,
  zeroAddress,
  type Hex,
} from 'viem';
import { describe, expect, it, vi } from 'vitest';

import { resolveLendDeployment } from '../deployments';
import { ORACLE_PRICE_SCALE, WAD, ST_ETH_RATE_SCALE } from '../math';
import { readLendIrm, readLendMarket, readLendPosition } from '../reads';

const account = '0x1111111111111111111111111111111111111111';
const word = (n: bigint) => numberToHex(n, { size: 32 });
const words = (...values: bigint[]) =>
  encodeAbiParameters(
    values.map(() => ({ type: 'uint256' })),
    values,
  );
const activation = [1n, 10n, 100n, 1n, 0n, 20n, 30n, 0n, 0n];
const dashboard = (debt = 10n) =>
  words(60n, 30n, 10n, 99n, 0n, 0n, debt, 0n, 0n, 0n, 0n);

const fixture = (slug = 'eth') => {
  const chainId = 560048;
  const deployment = 'hoodi-testnet';
  const config = resolveLendDeployment(chainId, deployment);
  const market = config?.markets.find((entry) => entry.id === slug);
  if (!market || !config) throw new Error('Missing fixture');
  const verified = { chainId, deployment, market, blockNumber: 41n };
  const responses = new Map<string, Hex | Error>();
  const set = (name: string, result: Hex | Error) =>
    responses.set(toFunctionSelector(name), result);
  set('market(bytes32)', words(500n, 1000n, 99n, 99000000n, 100n, WAD / 10n));
  set('guardianSignals()', padHex(market.guardianSignals));
  set('price()', word(ORACLE_PRICE_SCALE));
  set('collateralActivationConfig()', words(...activation));
  set('isFrozen()', word(0n));
  set('isPaused()', word(0n));
  set('hasBadDebt()', word(0n));
  set('maxDeposit()', word(100n));
  const irm =
    'borrowRateView((address,address,address,address,uint256),(uint128,uint128,uint128,uint128,uint128,uint128))';
  set(irm, word(1_000_000_000n));
  set('positionOf(address)', dashboard());
  set('position(bytes32,address)', words(0n, 10000000n, 100n));
  set('hasInstantActivation(address)', word(1n));
  set('balanceOf(address)', word(40n));
  set('convertToAssets(uint256)', word(25n));
  set('getQuorumFrontier()', word(98n));
  set('getWstETHByStETH(uint256)', word(ST_ETH_RATE_SCALE));
  set('getStETHByWstETH(uint256)', word(ST_ETH_RATE_SCALE));
  set('isBanned(bytes32,address)', word(0n));
  const request = vi.fn(async ({ method, params }) => {
    if (method === 'eth_chainId') return numberToHex(chainId);
    if (method === 'eth_getBlockByNumber')
      return { number: '0x2a', timestamp: '0x64', transactions: [] };
    if (method === 'eth_getBalance') return '0x07';
    if (method !== 'eth_call') throw new Error(method);
    const result = responses.get(params[0].data.slice(0, 10));
    if (result instanceof Error) throw result;
    if (!result) throw new Error('Unexpected getter');
    return result;
  });
  const client = createPublicClient({
    transport: custom({ request }, { retryCount: 0 }),
  });
  const read = () => readLendMarket(client, verified);
  const position = async () => readLendPosition(client, await read(), account);
  return { read, position, verified, client, set, request, irm };
};

describe('Lend snapshots', () => {
  it('pins every dependent call and separates collateral used for health and capacity', async () => {
    const { read, client, request, set, verified } = fixture();
    const snapshot = await read();
    expect(snapshot).toMatchObject({
      blockNumber: 42n,
      availableLiquidity: 401n,
      depositRoom: 98n,
      maxLtv: verified.market.lltv - WAD / 100n,
    });
    const p = await readLendPosition(client, snapshot, account);
    expect(p).toMatchObject({
      blockNumber: 42n,
      supplyShares: 40n,
      supplyAssets: 25n,
      debtAssets: 10n,
      nativeBalance: 7n,
      loanBalance: 40n,
      stEthBalance: 40n,
      stEthRate: { wstEthPerStEth: ST_ETH_RATE_SCALE },
      totalValue: 100n,
      activeValue: 60n,
      currentLtv: WAD / 10n,
      maxBorrowAssets: (60n * snapshot.maxLtv) / WAD - 10n,
      buckets: { active: 60n, activating: 30n, dust: 10n },
      hasInstantActivation: true,
    });
    set('getQuorumFrontier()', word(99n));
    expect(
      (await readLendPosition(client, snapshot, account)).buckets?.active,
    ).toBe(90n);
    for (const [{ method, params }] of request.mock.calls) {
      if (method === 'eth_call' || method === 'eth_getBalance')
        expect(params[1]).toBe('0x2a');
    }
  });
  it('does not request wrapped or native balances on treasury markets', async () => {
    const { position, request } = fixture('usdc-dejtrsy');
    expect(await position()).toMatchObject({
      nativeBalance: undefined,
      stEthBalance: undefined,
      stEthRate: undefined,
    });
    expect(
      request.mock.calls.some(([{ method }]) => method === 'eth_getBalance'),
    ).toBe(false);
  });
  it.each([
    [3, 'revert'],
    [-32603, 'unavailable'],
  ] as const)(
    'isolates oracle failure %i without a price override',
    async (code, reason) => {
      const { client, read, request, set } = fixture();
      const error = Object.assign(new Error('RPC failed'), { code });
      set('price()', error);
      set('positionOf(address)', error);
      const s = await read();
      expect(s).toMatchObject({ price: undefined, priceError: reason });
      const position = await readLendPosition(client, s, account);
      expect(position).toMatchObject({
        debtAssets: 10n,
        collateral: 100n,
        buckets: undefined,
        banned: false,
        currentLtv: undefined,
        maxBorrowAssets: undefined,
        withdraw: undefined,
        supplyAssets: 25n,
      });
      set('position(bytes32,address)', words(0n, 0n, 100n));
      expect(await readLendPosition(client, s, account)).toMatchObject({
        currentLtv: 0n,
        withdraw: { min: 100n, max: 100n },
      });
      for (const [{ method, params }] of request.mock.calls)
        if (method === 'eth_call') expect(params).toHaveLength(2);
    },
  );
  it('isolates the rate model and never represents unknown debt as zero', async () => {
    const { set, read, position, irm } = fixture();
    set(irm, new Error('timeout'));
    set('positionOf(address)', new Error('timeout'));
    expect(await read()).toMatchObject({
      rates: undefined,
      depositRoom: undefined,
      price: ORACLE_PRICE_SCALE,
    });
    expect(await position()).toMatchObject({
      debtAssets: undefined,
      borrowShares: 10000000n,
      withdraw: undefined,
      maxBorrowAssets: undefined,
    });
  });
  it('rejects a debt-free dashboard with outstanding shares even if rates fail', async () => {
    const { set, position, irm } = fixture();
    set(irm, new Error('timeout'));
    set('positionOf(address)', dashboard(0n));
    await expect(position()).rejects.toThrow('Inconsistent');
  });
  it('distinguishes frozen, paused and banned positions', async () => {
    const { set, position } = fixture();
    set('isFrozen()', word(1n));
    expect(await position()).toMatchObject({
      maxBorrowAssets: undefined,
      withdraw: undefined,
    });
    set('position(bytes32,address)', words(0n, 0n, 100n));
    set('positionOf(address)', dashboard(0n));
    expect((await position()).withdraw?.max).toBe(100n);
    set('isPaused()', word(1n));
    expect((await position()).withdraw).toBeUndefined();
    set('isPaused()', word(0n));
    set('isFrozen()', word(0n));
    set(
      'positionOf(address)',
      words(100n, 0n, 0n, 0n, 0n, 1n, 0n, 0n, 0n, 0n, 0n),
    );
    expect(await position()).toMatchObject({
      maxBorrowAssets: undefined,
      withdraw: { max: 100n },
    });
  });
  it('does not substitute an empty position on read failure or inconsistent debt', async () => {
    const { set, position } = fixture();
    set('positionOf(address)', dashboard(9n));
    await expect(position()).rejects.toThrow('Inconsistent');
    set('position(bytes32,address)', new Error('timeout'));
    await expect(position()).rejects.toThrow();
  });
  it.each([
    words(0n, 0n, 0n, 0n, 0n, 0n, 0n, 0n, 0n),
    words(1n, 10n, 1n, 12n, 0n, 10n, 30n, 0n, 0n),
  ])('rejects invalid activation config %#', async (value) => {
    const { set, read } = fixture();
    set('collateralActivationConfig()', value);
    await expect(read()).rejects.toThrow('Inconsistent');
  });
  it('rejects impossible fees and unregistered guardians', async () => {
    const { set, read } = fixture();
    set(
      'market(bytes32)',
      words(500n, 1000n, 99n, 99000000n, 100n, WAD / 4n + 1n),
    );
    await expect(read()).rejects.toThrow('Inconsistent');
    const other = fixture();
    other.set('guardianSignals()', padHex(zeroAddress));
    await expect(other.read()).rejects.toThrow('Inconsistent');
  });
  it('stops cancelled reads before fetching a snapshot', async () => {
    const { client, verified, request } = fixture();
    await expect(
      readLendMarket(client, verified, AbortSignal.abort()),
    ).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });
});

describe('interest rate models', () => {
  const setup = () => {
    const f = fixture();
    const { rateModel } = f.verified.market;
    if (rateModel.model !== 'adaptive')
      throw new Error('Missing adaptive fixture');
    const rate = 1_000_000_000n;
    f.set(
      'market(bytes32)',
      words(500n, 1000n, 400n, 99000000n, 90n, WAD / 10n),
    );
    f.set('marketIrm(bytes32)', padHex(rateModel.implementation));
    f.set('marketCurveConfig(bytes32)', padHex(rateModel.config));
    f.set('rateAtTarget(bytes32)', word(rate));
    f.set(
      'getCurveParams()',
      words(4n * WAD, 1n, (WAD * 4n) / 5n, rate, 0n, 2n * rate, 1_800_000_000n),
    );
    return f;
  };

  it('includes the exact cap between samples and pins the model to the rate block', async () => {
    const { client, read, request } = setup();
    const snapshot = await read();
    const result = await readLendIrm(client, snapshot);
    expect(result.target).toEqual(result.current);
    expect(result.current.borrowApy).toBe(snapshot.rates?.borrowApy);
    expect(result.current.supplyApy).toBe(snapshot.rates?.supplyApy);
    expect(result.cap?.utilization).toBeCloseTo(85 + 1 / 3, 7);
    expect(result.cap?.borrowApy).toBe(result.capApy);
    expect(result.points).toContainEqual(result.cap);
    expect(result.borrowToTarget).toBe(0n);
    for (const [{ method, params }] of request.mock.calls) {
      if (method === 'eth_call') expect(params[1]).toBe('0x2a');
    }
  });

  it.each([
    ['marketIrm(bytes32)', padHex(zeroAddress), 'implementation'],
    ['marketCurveConfig(bytes32)', padHex(zeroAddress), 'configuration'],
    ['rateAtTarget(bytes32)', word(1_000_000_001n), 'rate'],
  ] as const)(
    'rejects changed %s without following new targets',
    async (name, result, reason) => {
      const { client, set, read, request } = setup();
      set(name, result);
      await expect(readLendIrm(client, await read())).rejects.toThrow(reason);
      for (const [{ method, params }] of request.mock.calls) {
        if (method === 'eth_call') expect(params[0].to).not.toBe(zeroAddress);
      }
    },
  );
});
