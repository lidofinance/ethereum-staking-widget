import { getAddress } from 'viem';

import {
  LEND_TRANSACTIONS_RESPONSE_SCHEMA,
  lendHistoryResponseSchema,
  lendIndexerMarketResponseSchema,
  lendRewardsResponseSchema,
} from '../schemas';

const TX_HASH =
  '0x4b4d36308fae1caee1dd18b21562234c0293e33bc5805b2870515c361a4f1f77';
const WALLET = '0xcf17b63a3d1aaf9af9ee11123c7e1d1829cd2151';
const WALLET_CHECKSUMMED = getAddress(WALLET);
const TOKEN_META = { address: WALLET, symbol: 'WETH', decimals: 18 };

describe('lendHistoryResponseSchema', () => {
  it('reads a USD series from the field of its kind', () => {
    const history = lendHistoryResponseSchema('total-supply').parse({
      marketId: '0x01',
      interval: '1w',
      items: [
        {
          blockTime: '1791527688',
          totalSupplyCurrency: '1506.20248783',
          transactionHash: TX_HASH,
        },
      ],
    });

    expect(history).toEqual({
      interval: '1w',
      items: [
        {
          blockTime: 1791527688,
          value: 1506.20248783,
          transactionHash: TX_HASH,
        },
      ],
    });
  });

  it('reads a rate series as percent', () => {
    const history = lendHistoryResponseSchema('borrow-rate').parse({
      interval: '1h',
      items: [
        {
          blockTime: '1798010915',
          borrowRate: { perSecond: '730690154', aprPercent: '2.3043044696544' },
        },
      ],
    });

    expect(history.items).toEqual([
      { blockTime: 1798010915, value: 2.3043044696544, transactionHash: null },
    ]);
  });

  it('rejects an item without the value of its kind', () => {
    const schema = lendHistoryResponseSchema('total-borrow');
    const item = { blockTime: '1791527688', totalSupplyCurrency: '1' };

    expect(schema.safeParse({ interval: '1d', items: [item] }).success).toBe(
      false,
    );
  });

  it('rejects an unknown interval, a bad time and a bad value', () => {
    const schema = lendHistoryResponseSchema('total-supply');
    const item = { blockTime: '1791527688', totalSupplyCurrency: '1' };
    const parse = (body: unknown) => schema.safeParse(body).success;

    expect(parse({ interval: '2h', items: [item] })).toBe(false);
    expect(parse({ interval: '1d', items: [{ ...item, blockTime: '' }] })).toBe(
      false,
    );
    expect(
      parse({
        interval: '1d',
        items: [{ ...item, totalSupplyCurrency: 'none' }],
      }),
    ).toBe(false);
    expect(parse({ interval: '1d' })).toBe(false);
  });
});

describe('LEND_TRANSACTIONS_RESPONSE_SCHEMA', () => {
  const meta = { loanToken: TOKEN_META, collateralToken: TOKEN_META };
  const pagination = { total: 298, limit: 3, offset: 0 };
  const coreRow = {
    type: 'SupplyCollateral',
    blockTime: '1797322872',
    assets: '10000000000000000000',
    transactionHash: TX_HASH,
    source: 'core',
    receiver: null,
    caller: WALLET,
    onBehalf: WALLET,
  };

  it('reads a core row with the amount in base units', () => {
    const { items, pagination: parsedPagination } =
      LEND_TRANSACTIONS_RESPONSE_SCHEMA.parse({
        meta,
        pagination,
        items: [coreRow],
      });

    expect(parsedPagination.total).toBe(298);
    expect(items[0]).toEqual({
      type: 'SupplyCollateral',
      blockTime: 1797322872,
      assets: 10_000_000_000_000_000_000n,
      transactionHash: TX_HASH,
      source: 'core',
      receiver: null,
      caller: WALLET_CHECKSUMMED,
      onBehalf: WALLET_CHECKSUMMED,
    });
  });

  it('reads a row without a source as a core row', () => {
    const { source: _source, ...rowWithoutSource } = coreRow;
    const { items } = LEND_TRANSACTIONS_RESPONSE_SCHEMA.parse({
      meta,
      pagination,
      items: [rowWithoutSource],
    });

    expect(items[0].source).toBe('core');
  });

  it('reads a vault row by its owner', () => {
    const { items } = LEND_TRANSACTIONS_RESPONSE_SCHEMA.parse({
      meta,
      pagination,
      items: [
        {
          type: 'Supply',
          blockTime: '1797322872',
          assets: null,
          source: 'vault',
          owner: WALLET,
        },
      ],
    });

    expect(items[0]).toMatchObject({
      source: 'vault',
      owner: WALLET_CHECKSUMMED,
      assets: null,
    });
  });

  it('rejects a bad address, a bad amount, missing decimals and a missing total', () => {
    const parse = (body: unknown) =>
      LEND_TRANSACTIONS_RESPONSE_SCHEMA.safeParse(body).success;

    const body = { meta, pagination };

    expect(parse({ ...body, items: [] })).toBe(true);
    expect(parse({ ...body, items: [{ ...coreRow, onBehalf: '0x12' }] })).toBe(
      false,
    );
    expect(parse({ ...body, items: [{ ...coreRow, assets: '1.5' }] })).toBe(
      false,
    );
    expect(parse({ ...body, meta: { loanToken: TOKEN_META }, items: [] })).toBe(
      false,
    );
    expect(parse({ meta, items: [] })).toBe(false);
  });
});

describe('lendRewardsResponseSchema', () => {
  it('converts the total to base units of the loan token', () => {
    const body = { total: { rewards: '1.5', supplyAssets: '0' }, core: null };

    expect(lendRewardsResponseSchema(18).parse(body)).toEqual({
      rewards: 1_500_000_000_000_000_000n,
    });
    expect(lendRewardsResponseSchema(6).parse(body)).toEqual({
      rewards: 1_500_000n,
    });
  });

  it('keeps the sign of a negative total', () => {
    expect(
      lendRewardsResponseSchema(6).parse({ total: { rewards: '-0.5' } }),
    ).toEqual({ rewards: -500_000n });
  });

  it('rejects a total that is not a decimal and a missing total', () => {
    const schema = lendRewardsResponseSchema(18);

    expect(schema.safeParse({ total: { rewards: 'none' } }).success).toBe(
      false,
    );
    expect(schema.safeParse({}).success).toBe(false);
  });
});

describe('lendIndexerMarketResponseSchema', () => {
  it('converts the realized bad debt to base units', () => {
    const body = { loanToken: TOKEN_META, risks: { realizedBadDebt: '0.25' } };

    expect(lendIndexerMarketResponseSchema(18).parse(body)).toEqual({
      realizedBadDebt: 250_000_000_000_000_000n,
    });
  });

  it('has no bad debt when the indexer sends no risks', () => {
    expect(lendIndexerMarketResponseSchema(18).parse({})).toEqual({
      realizedBadDebt: undefined,
    });
  });

  it('rejects a bad debt that is not a decimal', () => {
    const body = { risks: { realizedBadDebt: 'none' } };

    expect(lendIndexerMarketResponseSchema(18).safeParse(body).success).toBe(
      false,
    );
  });
});
