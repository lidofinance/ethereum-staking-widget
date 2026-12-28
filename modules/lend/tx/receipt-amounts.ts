import { erc20Abi, isAddressEqual, parseEventLogs } from 'viem';

import { LEND_CORE_ABI, LEND_VAULT_ABI } from '../abi';

import type { Address, Hex, TransactionReceipt } from 'viem';

/** the logs of a mined transaction: what happened in the block */
export type LendReceiptLogs = TransactionReceipt['logs'];

const logsOf = (logs: LendReceiptLogs, contract: Address) =>
  logs.filter(({ address }) => isAddressEqual(address, contract));

type VaultLogsArgs = {
  logs: LendReceiptLogs;
  vault: Address;
  // a bundled call has an adapter as the sender and the receiver
  owner: Address;
};

export type LendFallbackExitAmounts = {
  assetsWithdrawn: bigint;
  collateralSeized: bigint;
  debtCanceled: bigint;
  sharesBurned: bigint;
};

/** what a fallback exit of the owner gave, as the vault logged it */
export const readLendFallbackExitAmounts = ({
  logs,
  vault,
  owner,
}: VaultLogsArgs): LendFallbackExitAmounts | undefined => {
  const exit = parseEventLogs({
    abi: LEND_VAULT_ABI,
    eventName: 'FallbackExit',
    logs: logsOf(logs, vault),
  }).find(({ args }) => isAddressEqual(args.owner, owner));
  if (!exit) return undefined;
  const { assetsWithdrawn, collateralSeized, debtCanceled, sharesBurned } =
    exit.args;
  return { assetsWithdrawn, collateralSeized, debtCanceled, sharesBurned };
};

/**
 * The assets a withdrawal of the owner gave. A fallback exit logs the same
 * event for the part it gives from the liquidity, so it reads as none here.
 */
export const readLendWithdrawnAssets = (
  args: VaultLogsArgs,
): bigint | undefined => {
  if (readLendFallbackExitAmounts(args)) return undefined;
  return parseEventLogs({
    abi: LEND_VAULT_ABI,
    eventName: 'Withdraw',
    logs: logsOf(args.logs, args.vault),
  }).find(({ args: { owner } }) => isAddressEqual(owner, args.owner))?.args
    .assets;
};

const isOneOf = (addresses: readonly Address[], address: Address) =>
  addresses.some((candidate) => isAddressEqual(candidate, address));

type RepayLogsArgs = {
  logs: LendReceiptLogs;
  core: Address;
  // the core holds every market
  marketId: Hex;
  onBehalf: Address;
  // Who sent the repay. Anyone can repay for the borrower, and a batch can
  // be mined with the calls of others.
  callers: readonly Address[];
};

/** the debt a repay closed: a repay of the whole debt takes what it is in the block */
export const readLendRepaidAssets = ({
  logs,
  core,
  marketId,
  onBehalf,
  callers,
}: RepayLogsArgs): bigint | undefined =>
  parseEventLogs({
    abi: LEND_CORE_ABI,
    eventName: 'Repay',
    logs: logsOf(logs, core),
  }).find(
    ({ args }) =>
      args.id.toLowerCase() === marketId.toLowerCase() &&
      isAddressEqual(args.onBehalf, onBehalf) &&
      isOneOf(callers, args.caller),
  )?.args.assets;

type TokenReceivedArgs = {
  logs: LendReceiptLogs;
  token: Address;
  // who the flow gets the token from: another transfer is not its payout
  sender: Address;
  receiver: Address;
};

/** what the sender moved to the receiver in the token */
export const readLendTokenReceived = ({
  logs,
  token,
  sender,
  receiver,
}: TokenReceivedArgs): bigint | undefined =>
  parseEventLogs({
    abi: erc20Abi,
    eventName: 'Transfer',
    logs: logsOf(logs, token),
  }).find(
    ({ args }) =>
      isAddressEqual(args.from, sender) && isAddressEqual(args.to, receiver),
  )?.args.value;
