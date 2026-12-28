import {
  BaseError,
  ContractFunctionRevertedError,
  encodeErrorResult,
  parseAbi,
} from 'viem';

import { LEND_CORE_ABI } from '../../abi/core';
import { LEND_ERRORS_ABI } from '../../abi/errors';
import { findLendRevertReason, getLendRevertMessage } from '../revert-reason';

const STRING_ERROR_ABI = parseAbi(['error Error(string reason)']);

const frozenMarketData = encodeErrorResult({
  abi: LEND_ERRORS_ABI,
  errorName: 'MarketIsFrozen',
});
const supplyCapData = encodeErrorResult({
  abi: LEND_ERRORS_ABI,
  errorName: 'SupplyCapExceeded',
  args: [100n, 101n],
});
const stringRevertData = (reason: string) =>
  encodeErrorResult({
    abi: STRING_ERROR_ABI,
    errorName: 'Error',
    args: [reason],
  });

describe('findLendRevertReason', () => {
  it('names a Lend error the ABI of the called function does not have', () => {
    const revert = new ContractFunctionRevertedError({
      abi: LEND_CORE_ABI,
      data: frozenMarketData,
      functionName: 'borrow',
    });

    expect(findLendRevertReason(revert)).toBe('MarketIsFrozen');
  });

  it('finds the revert under the errors that wrap it', () => {
    const revert = new ContractFunctionRevertedError({
      abi: LEND_ERRORS_ABI,
      data: supplyCapData,
      functionName: 'deposit',
    });
    const wrapped = new BaseError('call failed', {
      cause: new BaseError('estimate failed', { cause: revert }),
    });

    expect(findLendRevertReason(wrapped)).toBe('SupplyCapExceeded');
  });

  it('reads raw revert data of an RPC error, plain or nested', () => {
    expect(findLendRevertReason({ data: frozenMarketData })).toBe(
      'MarketIsFrozen',
    );
    expect(findLendRevertReason({ data: { data: frozenMarketData } })).toBe(
      'MarketIsFrozen',
    );
    expect(findLendRevertReason({ revertReason: frozenMarketData })).toBe(
      'MarketIsFrozen',
    );
  });

  it('reads a revert string without the "execution reverted" prefix', () => {
    expect(
      findLendRevertReason({
        data: stringRevertData('insufficient liquidity'),
      }),
    ).toBe('insufficient liquidity');
  });

  it('has no reason for an RPC message in place of a revert string', () => {
    expect(
      findLendRevertReason({
        data: stringRevertData('Internal JSON-RPC error'),
      }),
    ).toBeUndefined();
  });

  it('has no reason for an error without revert data', () => {
    expect(findLendRevertReason(new Error('network down'))).toBeUndefined();
    expect(findLendRevertReason({ data: '0x' })).toBeUndefined();
    expect(findLendRevertReason(undefined)).toBeUndefined();
  });

  it('stops on an error chain that points back to itself', () => {
    const loop: { cause?: unknown } = {};
    loop.cause = loop;

    expect(findLendRevertReason(loop)).toBeUndefined();
  });
});

describe('getLendRevertMessage', () => {
  it('explains the known reverts', () => {
    expect(getLendRevertMessage('MarketIsFrozen')).toBe('The market is frozen');
    expect(getLendRevertMessage('InsufficientActiveCollateral')).toBe(
      'Position would become unhealthy',
    );
    expect(getLendRevertMessage('SupplyCapExceeded')).toBe(
      'Supply cap changed',
    );
  });

  it('names the token when the balance or the allowance is short', () => {
    expect(getLendRevertMessage('ERC20InsufficientAllowance', 'wstETH')).toBe(
      'Insufficient wstETH balance or allowance',
    );
    expect(getLendRevertMessage('BALANCE_EXCEEDED')).toBe(
      'Insufficient balance or allowance',
    );
  });

  it('does not read a reason as a key of the object prototype', () => {
    expect(getLendRevertMessage('constructor')).toBe(
      'Transaction would fail: constructor',
    );
    expect(getLendRevertMessage('__proto__')).toBe(
      'Transaction would fail: __proto__',
    );
  });

  it('hides a reason that is not short plain text', () => {
    expect(getLendRevertMessage('Claim at https://example.org')).toBe(
      'Transaction would fail',
    );
    expect(getLendRevertMessage('ok\u202Eetis live')).toBe(
      'Transaction would fail',
    );
    expect(getLendRevertMessage('a'.repeat(81))).toBe('Transaction would fail');
  });

  it('shows an unknown reason as it is', () => {
    expect(getLendRevertMessage('SomethingNew')).toBe(
      'Transaction would fail: SomethingNew',
    );
  });

  it.each([
    [
      'ExitBelowMinimum',
      'The amounts you receive changed. Check them and try again.',
    ],
    [
      'BurnBelowMinimum',
      'The amounts you receive changed. Check them and try again.',
    ],
    ['NothingSettled', 'Nothing can be withdrawn over the liquidity now'],
    [
      'ZeroMorphoSupplyShares',
      'Nothing can be withdrawn over the liquidity now',
    ],
    ['settlement disabled', 'Fallback exit is not enabled in this market'],
  ])('names the refusal of a fallback exit: %s', (reason, message) => {
    expect(getLendRevertMessage(reason)).toBe(message);
  });
});
