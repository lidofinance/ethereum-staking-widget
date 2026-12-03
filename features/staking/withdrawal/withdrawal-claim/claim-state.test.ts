import { describe, expect, it } from 'vitest';
import type { Address } from 'viem';

import type {
  TransactionManagerState,
  TransactionRecord,
  TransactionStatus,
} from 'modules/web3';

import type { RequestStatusClaimable, WithdrawalRequests } from '../requests';
import { CLAIM_KIND, isClaimPending, withoutClaimed } from './claim-state';

const ACCOUNT: Address = '0x00000000000000000000000000000000000000aa';
const OTHER: Address = '0x00000000000000000000000000000000000000bb';
const SCOPE = { chainId: 1, address: ACCOUNT };

const record = (
  id: string,
  overrides: Partial<TransactionRecord> = {},
  status: TransactionStatus = 'pending',
): TransactionRecord => ({
  id,
  kind: CLAIM_KIND,
  label: 'Claim',
  chainId: 1,
  from: ACCOUNT,
  token: 'ETH',
  status,
  startedAt: 0,
  ...overrides,
});

const stateOf = (...records: TransactionRecord[]): TransactionManagerState => ({
  transactions: new Map(records.map((r) => [r.id, r])),
  currentId: records.at(-1)?.id ?? null,
});

describe('isClaimPending', () => {
  it('sees a pending claim of the account on the chain', () => {
    expect(isClaimPending(stateOf(record('a')), SCOPE)).toBe(true);
  });

  it('matches the account whatever its case', () => {
    const from = ACCOUNT.toUpperCase().replace('0X', '0x') as Address;
    expect(isClaimPending(stateOf(record('a', { from })), SCOPE)).toBe(true);
  });

  it('stops seeing it once it finished', () => {
    const state = stateOf(record('a', {}, 'rejected'));
    expect(isClaimPending(state, SCOPE)).toBe(false);
  });

  it('finds it by kind, not by its label', () => {
    const relabelled = stateOf(record('a', { label: 'Claim ETH' }));
    expect(isClaimPending(relabelled, SCOPE)).toBe(true);
    const unkinded = stateOf(record('b', { kind: undefined }));
    expect(isClaimPending(unkinded, SCOPE)).toBe(false);
  });

  it('ignores other transactions, accounts and chains', () => {
    const state = stateOf(
      record('stake', { kind: 'stake', label: 'Stake' }),
      record('other-account', { from: OTHER }),
      record('other-chain', { chainId: 10 }),
    );

    expect(isClaimPending(state, SCOPE)).toBe(false);
    expect(isClaimPending(state, { chainId: 1 })).toBe(false);
  });
});

const claimable = (stringId: string, eth: bigint): RequestStatusClaimable =>
  ({
    stringId,
    id: BigInt(stringId),
    claimableEth: eth,
    amountOfStETH: eth + 1n,
  }) as RequestStatusClaimable;

const requestsOf = (...ready: RequestStatusClaimable[]): WithdrawalRequests =>
  ({
    pendingRequests: [],
    sortedClaimableRequests: ready,
    pendingCount: 0,
    readyCount: ready.length,
    claimedCount: ready.length,
    pendingAmountOfStETH: 0n,
    claimableAmountOfStETH: ready.reduce((s, r) => s + r.amountOfStETH, 0n),
    claimableAmountOfETH: ready.reduce((s, r) => s + r.claimableEth, 0n),
  }) as unknown as WithdrawalRequests;

describe('withoutClaimed', () => {
  it('drops the claimed requests and their amounts', () => {
    const data = requestsOf(
      claimable('1', 10n),
      claimable('2', 20n),
      claimable('3', 30n),
    );
    const left = withoutClaimed(data, new Set(['1', '3']));

    expect(left.sortedClaimableRequests.map((r) => r.stringId)).toEqual(['2']);
    expect(left.readyCount).toBe(1);
    expect(left.claimableAmountOfETH).toBe(20n);
    expect(left.claimableAmountOfStETH).toBe(21n);
  });

  it('keeps what the totals count past the shown requests', () => {
    // the totals of a list cut at the shown max: one more request beyond it
    const data = {
      ...requestsOf(claimable('1', 10n)),
      readyCount: 2,
      claimableAmountOfETH: 15n,
      claimableAmountOfStETH: 17n,
    };
    const left = withoutClaimed(data, new Set(['1']));

    expect(left.readyCount).toBe(1);
    expect(left.claimableAmountOfETH).toBe(5n);
    expect(left.claimableAmountOfStETH).toBe(6n);
  });

  it('keeps the data as is when none of it was claimed', () => {
    const data = requestsOf(claimable('1', 10n));
    expect(withoutClaimed(data, new Set(['9']))).toBe(data);
  });
});
