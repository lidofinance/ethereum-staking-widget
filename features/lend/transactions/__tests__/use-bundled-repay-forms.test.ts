import {
  encodeAbiParameters,
  encodeEventTopics,
  getAddress,
  parseAbi,
} from 'viem';

import { isRepayPaidInEth } from '../use-bundled-repay-forms';

import type { Address, TransactionReceipt } from 'viem';

const WETH = getAddress('0x00000000000000000000000000000000000000b0');
const ADAPTER = getAddress('0x00000000000000000000000000000000000000ad');
const OTHER = getAddress('0x00000000000000000000000000000000000000e2');

const WETH_DEPOSIT_ABI = parseAbi([
  'event Deposit(address indexed dst, uint256 wad)',
]);

const wrapLog = (token: Address, dst: Address) => ({
  address: token,
  topics: encodeEventTopics({
    abi: WETH_DEPOSIT_ABI,
    eventName: 'Deposit',
    args: { dst },
  }),
  data: encodeAbiParameters([{ type: 'uint256' }], [1n]),
});

const receiptOf = (...logs: object[]) =>
  ({ logs }) as unknown as Pick<TransactionReceipt, 'logs'>;

describe('isRepayPaidInEth', () => {
  it('is true when ETH was wrapped for the sender of the repay', () => {
    expect(
      isRepayPaidInEth(receiptOf(wrapLog(WETH, ADAPTER)), WETH, ADAPTER),
    ).toBe(true);
  });

  it('is false without a wrap, for a wrap to another address or of another token', () => {
    expect(isRepayPaidInEth(receiptOf(), WETH, ADAPTER)).toBe(false);
    expect(
      isRepayPaidInEth(receiptOf(wrapLog(WETH, OTHER)), WETH, ADAPTER),
    ).toBe(false);
    expect(
      isRepayPaidInEth(receiptOf(wrapLog(OTHER, ADAPTER)), WETH, ADAPTER),
    ).toBe(false);
  });
});
