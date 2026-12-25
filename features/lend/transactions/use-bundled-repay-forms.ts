import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { isAddressEqual, parseAbi, parseEventLogs } from 'viem';

import { lendKeys, type LendMarketReadArgs } from 'modules/lend';
import { STRATEGY_IMMUTABLE } from 'modules/query';

import type { Address, TransactionReceipt } from 'viem';
import type { BundledRepay, BundledRepayForms } from './utils/row-token';

const WETH_DEPOSIT_ABI = parseAbi([
  'event Deposit(address indexed dst, uint256 wad)',
]);

/**
 * The adapter wraps the ETH it is sent, so a wrap to the sender of the repay
 * in the receipt means the repay was sent in ETH.
 */
export const isRepayPaidInEth = (
  { logs }: Pick<TransactionReceipt, 'logs'>,
  weth: Address,
  caller: Address,
) =>
  parseEventLogs({
    abi: WETH_DEPOSIT_ABI,
    logs: logs.filter(({ address }) => isAddressEqual(address, weth)),
  }).some(({ args }) => isAddressEqual(args.dst, caller));

/**
 * Reads the receipts of the bundled repays on the page. A receipt that
 * cannot be read counts as a repay in the token of the market.
 */
export const useBundledRepayForms = (
  repays: BundledRepay[],
  readArgs: LendMarketReadArgs | undefined,
  // the wrapped token of the bundler; undefined where a repay has one form
  weth: Address | undefined,
): BundledRepayForms => {
  const forms = useQueries({
    queries:
      readArgs && weth
        ? repays.map(({ hash, caller }) => ({
            queryKey: lendKeys.repayForm({
              chainId: readArgs.deployment.chainId,
              hash,
              caller,
            }),
            // a receipt does not change
            ...STRATEGY_IMMUTABLE,
            queryFn: async () => {
              const receipt = await readArgs.publicClient.getTransactionReceipt(
                { hash },
              );
              return isRepayPaidInEth(receipt, weth, caller);
            },
          }))
        : [],
    combine: (results) =>
      results.flatMap(({ data, isError }, index): [string, boolean][] => {
        if (data !== undefined) return [[repays[index].hash, data]];
        return isError ? [[repays[index].hash, false]] : [];
      }),
  });

  return useMemo(() => new Map(forms), [forms]);
};
