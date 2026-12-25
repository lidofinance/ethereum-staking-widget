import {
  createPublicClient,
  custom,
  encodeAbiParameters,
  toFunctionSelector,
  padHex,
  type Hex,
} from 'viem';
import invariant from 'tiny-invariant';

import { LEND_DEPLOYMENTS } from '../deployments';
import { ORACLE_PRICE_SCALE, WAD } from '../math/units';
import { readLendMarket } from '../reads/market';
import { readLendPosition } from '../reads/position';
import { readLendRateModel } from '../reads/rate-model';
import { readLendVaultSymbol } from '../reads/vault-symbol';

const ACCOUNT = '0x1111111111111111111111111111111111111111';
const BLOCK_NUMBER_HEX = '0x2a';
const BORROW_RATE_VIEW =
  'borrowRateView((address,address,address,address,uint256),(uint128,uint128,uint128,uint128,uint128,uint128))';

const RATE_AT_TARGET = 4_000_000_000n;
// the adaptive curve at 19.8% utilization: 0.25 + 0.75 * 0.22 of the target rate
const BORROW_RATE = (RATE_AT_TARGET * 415n) / 1000n;

const encodeWords = (...values: bigint[]) =>
  encodeAbiParameters(
    values.map(() => ({ type: 'uint256' })),
    values,
  );
// active 60, activating 30, dust 10, unlockTime 99
const encodeControllerPosition = (debt = 10n, banned = 0n) =>
  encodeWords(60n, 30n, 10n, 99n, 0n, banned, debt, 0n, 0n, 0n, 0n);

const createFixture = () => {
  const deployment = LEND_DEPLOYMENTS['hoodi-testnet'];
  const market = deployment.markets.find(({ id }) => id === 'eth');
  invariant(market, 'the deployment has an ETH market');

  const responses = new Map<string, Hex | Error>();
  const setResponse = (signature: string, response: Hex | Error) =>
    responses.set(toFunctionSelector(signature), response);

  // supply 500, borrow 99 at 99e6 shares, last update at 100, 10% fee
  setResponse(
    'market(bytes32)',
    encodeWords(500n, 1000n, 99n, 99_000_000n, 100n, WAD / 10n),
  );
  setResponse('price()', encodeWords(ORACLE_PRICE_SCALE));
  // minActivationAmount 20, no activating lock
  setResponse(
    'collateralActivationConfig()',
    encodeWords(1n, 10n, 100n, 1n, 0n, 20n, 30n, 0n, 0n),
  );
  setResponse('isFrozen()', encodeWords(0n));
  setResponse('isPaused()', encodeWords(0n));
  setResponse('hasBadDebt()', encodeWords(0n));
  setResponse('maxDeposit()', encodeWords(100n));
  setResponse(BORROW_RATE_VIEW, encodeWords(BORROW_RATE));
  setResponse('positionOf(address)', encodeControllerPosition());
  setResponse('position(bytes32,address)', encodeWords(0n, 10_000_000n, 100n));
  setResponse('balanceOf(address)', encodeWords(40n));
  setResponse('convertToAssets(uint256)', encodeWords(25n));
  setResponse('getQuorumFrontier()', encodeWords(98n));

  const request = vi.fn(async ({ method, params }) => {
    if (method === 'eth_getBlockByNumber')
      return { number: BLOCK_NUMBER_HEX, timestamp: '0x64', transactions: [] };
    if (method !== 'eth_call') throw new Error(`unexpected ${method}`);
    const response = responses.get(params[0].data.slice(0, 10));
    if (response instanceof Error) throw response;
    if (!response) throw new Error('unexpected contract call');
    return response;
  });
  const publicClient = createPublicClient({
    transport: custom({ request }, { retryCount: 0 }),
  });

  // adaptive model: target 90%, steepness 4, no adaptation, no cap
  invariant(market.rateModel.model === 'adaptive', 'an adaptive model');
  setResponse('marketIrm(bytes32)', padHex(market.rateModel.implementation));
  setResponse('marketCurveConfig(bytes32)', padHex(market.rateModel.config));
  setResponse('rateAtTarget(bytes32)', encodeWords(RATE_AT_TARGET));
  setResponse(
    'getCurveParams()',
    encodeWords(
      4n * WAD,
      0n,
      (9n * WAD) / 10n,
      RATE_AT_TARGET,
      0n,
      10n * RATE_AT_TARGET,
      0n,
    ),
  );

  const readMarket = () => readLendMarket(publicClient, deployment, market);
  const readPosition = async () =>
    readLendPosition(publicClient, deployment, await readMarket(), ACCOUNT);

  const readRateModel = async () =>
    readLendRateModel(publicClient, await readMarket());
  const readVaultSymbol = () => readLendVaultSymbol(publicClient, market.vault);

  return {
    market,
    request,
    setResponse,
    readMarket,
    readPosition,
    readRateModel,
    readVaultSymbol,
  };
};

describe('readLendMarket', () => {
  it('reads the totals, the rates and the deposit room', async () => {
    const { market, readMarket } = createFixture();
    const snapshot = await readMarket();

    expect(snapshot).toMatchObject({
      blockNumber: 42n,
      blockTimestamp: 100n,
      price: ORACLE_PRICE_SCALE,
      availableLiquidity: 401n,
      utilizationWad: (99n * WAD) / 500n,
      maxLtv: market.lltv - WAD / 100n,
      depositRoom: 98n,
      isFrozen: false,
      isPaused: false,
      hasBadDebt: false,
    });
    expect(snapshot.rates?.borrowApy).toBeGreaterThan(0);
  });

  it('pins every contract call to the block it read', async () => {
    const { request, readPosition } = createFixture();
    await readPosition();

    const contractCalls = request.mock.calls.filter(
      ([{ method }]) => method === 'eth_call',
    );
    expect(contractCalls.length).toBeGreaterThan(0);
    for (const [{ params }] of contractCalls) {
      expect(params[1]).toBe(BLOCK_NUMBER_HEX);
    }
  });

  it('keeps the market without a price when the oracle fails', async () => {
    const { setResponse, readMarket } = createFixture();
    setResponse('price()', new Error('execution reverted'));

    const snapshot = await readMarket();
    expect(snapshot.price).toBeUndefined();
    expect(snapshot.availableLiquidity).toBe(401n);
  });

  it('keeps the market without rates when the rate model fails', async () => {
    const { setResponse, readMarket } = createFixture();
    setResponse(BORROW_RATE_VIEW, new Error('timeout'));

    expect(await readMarket()).toMatchObject({
      rates: undefined,
      depositRoom: undefined,
      price: ORACLE_PRICE_SCALE,
    });
  });

  it('shows no liquidity when the borrow is above the supply', async () => {
    const { setResponse, readMarket } = createFixture();
    setResponse(
      'market(bytes32)',
      encodeWords(90n, 1000n, 99n, 99_000_000n, 100n, 0n),
    );

    expect((await readMarket()).availableLiquidity).toBe(0n);
  });

  it('fails when the market state cannot be read', async () => {
    const { setResponse, readMarket } = createFixture();
    setResponse('market(bytes32)', new Error('timeout'));

    await expect(readMarket()).rejects.toThrow();
  });
});

describe('readLendPosition', () => {
  it('reads the supply, the collateral parts and the limits', async () => {
    const { readMarket, readPosition } = createFixture();
    const { maxLtv } = await readMarket();

    expect(await readPosition()).toMatchObject({
      account: ACCOUNT,
      blockNumber: 42n,
      supplyShares: 40n,
      supplyAssets: 25n,
      collateral: 100n,
      borrowShares: 10_000_000n,
      debtAssets: 10n,
      banned: false,
      buckets: { active: 60n, activating: 30n, dust: 10n },
      totalValue: 100n,
      activeValue: 60n,
      currentLtv: WAD / 10n,
      borrowRoom: (60n * maxLtv) / WAD - 10n,
    });
  });

  it('counts a matured lot as active once the guardians cover its unlock', async () => {
    const { setResponse, readPosition } = createFixture();
    setResponse('getQuorumFrontier()', encodeWords(99n));

    expect((await readPosition()).buckets).toMatchObject({
      active: 90n,
      activating: 0n,
      dust: 10n,
    });
  });

  it('keeps the debt without the collateral parts when the oracle fails', async () => {
    const { setResponse, readPosition } = createFixture();
    const error = new Error('execution reverted');
    setResponse('price()', error);
    setResponse('positionOf(address)', error);

    expect(await readPosition()).toMatchObject({
      debtAssets: 10n,
      collateral: 100n,
      buckets: undefined,
      banned: undefined,
      currentLtv: undefined,
      withdrawLimit: undefined,
      supplyAssets: 25n,
    });
  });

  it('lets a position without debt leave when the oracle fails', async () => {
    const { setResponse, readPosition } = createFixture();
    const error = new Error('execution reverted');
    setResponse('price()', error);
    setResponse('positionOf(address)', error);
    setResponse('position(bytes32,address)', encodeWords(0n, 0n, 100n));

    expect(await readPosition()).toMatchObject({
      currentLtv: 0n,
      withdrawLimit: { min: 100n, max: 100n },
    });
  });

  it('never shows an unknown debt as zero', async () => {
    const { setResponse, readPosition } = createFixture();
    setResponse(BORROW_RATE_VIEW, new Error('timeout'));
    setResponse('positionOf(address)', new Error('timeout'));

    expect(await readPosition()).toMatchObject({
      debtAssets: undefined,
      borrowShares: 10_000_000n,
      withdrawLimit: undefined,
    });
  });

  it('offers no borrow in a frozen market and no withdrawal with debt', async () => {
    const { setResponse, readPosition } = createFixture();
    setResponse('isFrozen()', encodeWords(1n));
    const frozen = await readPosition();
    expect(frozen).toMatchObject({
      canWithdrawCollateral: false,
    });
    // what the collateral backs stays known while the market does not lend
    expect(frozen.borrowRoom).toBeDefined();

    setResponse('position(bytes32,address)', encodeWords(0n, 0n, 100n));
    setResponse('positionOf(address)', encodeControllerPosition(0n));
    const debtFree = await readPosition();
    expect(debtFree.canWithdrawCollateral).toBe(true);
    expect(debtFree.withdrawLimit?.max).toBe(100n);
  });

  it('offers no withdrawal in a paused market', async () => {
    const { setResponse, readPosition } = createFixture();
    setResponse('isPaused()', encodeWords(1n));

    const position = await readPosition();
    expect(position).toMatchObject({
      canWithdrawCollateral: false,
    });
    // the limit of the position stays known while the market holds it
    expect(position.withdrawLimit).toBeDefined();
  });

  it('offers no borrow to a banned account', async () => {
    const { setResponse, readPosition } = createFixture();
    setResponse('positionOf(address)', encodeControllerPosition(10n, 1n));

    const position = await readPosition();
    expect(position.banned).toBe(true);
    // what the collateral backs stays known for an account that cannot borrow
    expect(position.borrowRoom).toBeDefined();
    expect(position.withdrawLimit).toBeDefined();
  });

  it('fails when the core position cannot be read', async () => {
    const { setResponse, readPosition } = createFixture();
    setResponse('position(bytes32,address)', new Error('timeout'));

    await expect(readPosition()).rejects.toThrow();
  });

  it('fails when the controller position cannot be read although the oracle works', async () => {
    const { setResponse, readPosition } = createFixture();
    setResponse('positionOf(address)', new Error('timeout'));

    await expect(readPosition()).rejects.toThrow();
  });
});

describe('readLendRateModel', () => {
  it('reads the curve whose current point is the market rate', async () => {
    const { market, readMarket, readRateModel } = createFixture();
    const snapshot = await readMarket();
    const rateModel = await readRateModel();

    expect(rateModel).toMatchObject({
      blockNumber: 42n,
      model: 'adaptive',
      implementation: market.rateModel.implementation,
      utilizationWad: snapshot.utilizationWad,
      // 90% of the supply of 500 less the borrow of 99
      borrowToTarget: 351n,
      capApy: undefined,
    });
    expect(rateModel.current.borrowApy).toBe(snapshot.rates?.borrowApy);
    expect(rateModel.target.utilizationPercent).toBe(90);
  });

  it('fails when the router points at another model', async () => {
    const { setResponse, readRateModel } = createFixture();
    setResponse('marketIrm(bytes32)', padHex(ACCOUNT));

    await expect(readRateModel()).rejects.toThrow('implementation');
  });

  it('fails when the model uses another configuration', async () => {
    const { setResponse, readRateModel } = createFixture();
    setResponse('marketCurveConfig(bytes32)', padHex(ACCOUNT));

    await expect(readRateModel()).rejects.toThrow('configuration');
  });

  it('fails when the curve does not give the market rate', async () => {
    const { setResponse, readRateModel } = createFixture();
    setResponse('rateAtTarget(bytes32)', encodeWords(RATE_AT_TARGET + 1000n));

    await expect(readRateModel()).rejects.toThrow('does not match');
  });

  it('fails for a market without rates', async () => {
    const { setResponse, readRateModel } = createFixture();
    setResponse(BORROW_RATE_VIEW, new Error('timeout'));

    await expect(readRateModel()).rejects.toThrow('no rates');
  });
});

describe('readLendVaultSymbol', () => {
  const encodeString = (text: string) =>
    encodeAbiParameters([{ type: 'string' }], [text]);

  it('reads the vault token symbol', async () => {
    const { setResponse, readVaultSymbol } = createFixture();
    setResponse('symbol()', encodeString('lendWETHwstETH'));

    expect(await readVaultSymbol()).toBe('lendWETHwstETH');
  });

  it('rejects a symbol that is not a plain token name', async () => {
    const { setResponse, readVaultSymbol } = createFixture();
    setResponse('symbol()', encodeString('<b>token</b>'));

    await expect(readVaultSymbol()).rejects.toThrow('Invalid vault symbol');
  });
});
