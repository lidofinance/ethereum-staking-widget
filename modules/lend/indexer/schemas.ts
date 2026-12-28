import { z } from 'zod';
import { parseUnits } from 'viem';

import {
  ADDRESS_SCHEMA,
  BIGINT_STRING_SCHEMA,
  HASH_SCHEMA,
  TOKEN_DECIMALS_SCHEMA,
  UNIX_TIMESTAMP_SCHEMA,
  decimalToUnitsSchema,
} from 'utils/zod';

// The schemas check only the fields the app reads: a new indexer field does not break them.

export const LEND_HISTORY_KINDS = [
  'total-supply',
  'total-borrow',
  'total-liquidity',
  'supply-rate',
  'borrow-rate',
] as const;

export type LendHistoryKind = (typeof LEND_HISTORY_KINDS)[number];

const LEND_RATE_KINDS: readonly LendHistoryKind[] = [
  'supply-rate',
  'borrow-rate',
];

/** a rate series is in percent, the other series are in USD */
export const isLendRateKind = (kind: LendHistoryKind) =>
  LEND_RATE_KINDS.includes(kind);

// unix seconds arrive as a digit string
const BLOCK_TIME_SCHEMA = BIGINT_STRING_SCHEMA.transform(Number).pipe(
  UNIX_TIMESTAMP_SCHEMA,
);

// a chart value: display only, so any finite JS number is enough
const DECIMAL_NUMBER_SCHEMA = z
  .string()
  .min(1)
  .transform(Number)
  .pipe(z.number());

const RATE_SCHEMA = z
  .object({ aprPercent: DECIMAL_NUMBER_SCHEMA })
  .transform(({ aprPercent }) => aprPercent);

// the item field that holds the value of each series
const HISTORY_VALUE_FIELD: Record<LendHistoryKind, string> = {
  'total-supply': 'totalSupplyCurrency',
  'total-borrow': 'totalBorrowCurrency',
  'total-liquidity': 'totalLiquidityCurrency',
  'supply-rate': 'supplyRate',
  'borrow-rate': 'borrowRate',
};

export const lendHistoryResponseSchema = (kind: LendHistoryKind) => {
  const valueField = HISTORY_VALUE_FIELD[kind];
  const valueSchema = isLendRateKind(kind)
    ? RATE_SCHEMA
    : DECIMAL_NUMBER_SCHEMA;

  return z.object({
    // the bucket size the indexer picked for the requested window
    interval: z.enum(['event', '1h', '1d', '1w', '1mo']),
    items: z.array(
      z
        .looseObject({
          blockTime: BLOCK_TIME_SCHEMA,
          transactionHash: HASH_SCHEMA.nullish(),
        })
        .transform((item, ctx) => {
          const value = valueSchema.safeParse(item[valueField]);
          if (!value.success) {
            ctx.addIssue({
              code: 'custom',
              message: `Expected a value in ${valueField}`,
            });
            return z.NEVER;
          }
          return {
            blockTime: item.blockTime,
            transactionHash: item.transactionHash ?? null,
            value: value.data,
          };
        }),
    ),
  });
};

export type LendHistory = z.infer<ReturnType<typeof lendHistoryResponseSchema>>;

const NULLABLE_ADDRESS_SCHEMA = ADDRESS_SCHEMA.nullable();

const TRANSACTION_FIELDS = {
  type: z.string(),
  blockTime: BLOCK_TIME_SCHEMA,
  // in base units of the token the row moves
  assets: BIGINT_STRING_SCHEMA.transform(BigInt).nullable(),
  transactionHash: HASH_SCHEMA.optional(),
};

// the wallet is `onBehalf`; `caller` is the bundler adapter on a bundled call
const CORE_TRANSACTION_SCHEMA = z.object({
  ...TRANSACTION_FIELDS,
  // rows indexed before the vault handlers have no source
  source: z.literal('core').default('core'),
  receiver: NULLABLE_ADDRESS_SCHEMA,
  caller: NULLABLE_ADDRESS_SCHEMA,
  onBehalf: NULLABLE_ADDRESS_SCHEMA,
});

// the wallet is `owner`; `sender` is the bundler adapter on a bundled call
const VAULT_TRANSACTION_SCHEMA = z.object({
  ...TRANSACTION_FIELDS,
  source: z.literal('vault'),
  owner: ADDRESS_SCHEMA,
  sender: NULLABLE_ADDRESS_SCHEMA.optional(),
  receiver: NULLABLE_ADDRESS_SCHEMA.optional(),
});

/** one row of the transactions list, as the indexer sends it */
export const LEND_TRANSACTION_SCHEMA = z.union([
  VAULT_TRANSACTION_SCHEMA,
  CORE_TRANSACTION_SCHEMA,
]);

const TOKEN_META_SCHEMA = z.object({ decimals: TOKEN_DECIMALS_SCHEMA });

const COUNT_SCHEMA = z.number().int().min(0);

export const LEND_TRANSACTIONS_RESPONSE_SCHEMA = z.object({
  meta: z.object({
    loanToken: TOKEN_META_SCHEMA,
    collateralToken: TOKEN_META_SCHEMA,
  }),
  // every row the filters match; `items` is one page of them
  pagination: z.object({ total: COUNT_SCHEMA }),
  items: z.array(LEND_TRANSACTION_SCHEMA),
});

export type LendTransactions = z.infer<
  typeof LEND_TRANSACTIONS_RESPONSE_SCHEMA
>;
export type LendTransaction = LendTransactions['items'][number];
/** a row before it is parsed: amounts and times are strings */
export type LendTransactionJson = z.input<typeof LEND_TRANSACTION_SCHEMA>;

// a decimal string that can be negative, in base units
const signedDecimalToUnitsSchema = (decimals: number) =>
  z.string().transform((value, ctx) => {
    try {
      return parseUnits(value, decimals);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'Expected a decimal string' });
      return z.NEVER;
    }
  });

/** the rewards of an account, summed over the core and the vault */
export const lendRewardsResponseSchema = (loanDecimals: number) =>
  z
    .object({
      total: z.object({ rewards: signedDecimalToUnitsSchema(loanDecimals) }),
    })
    .transform(({ total }) => ({ rewards: total.rewards }));

export type LendRewards = z.infer<ReturnType<typeof lendRewardsResponseSchema>>;

export const lendIndexerMarketResponseSchema = (loanDecimals: number) =>
  z
    .object({
      // an indexer without the bad debt column sends no risks
      risks: z
        .object({ realizedBadDebt: decimalToUnitsSchema(loanDecimals) })
        .optional(),
    })
    .transform(({ risks }) => ({ realizedBadDebt: risks?.realizedBadDebt }));

export type LendIndexerMarket = z.infer<
  ReturnType<typeof lendIndexerMarketResponseSchema>
>;
