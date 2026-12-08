import { parseEther } from 'viem';

import { ValidationError } from 'shared/hook-form/validation/validation-error';

import {
  validateVaultBalance,
  validateVaultCapacity,
  validateVaultMin,
} from '../validation';

const catchError = (fn: () => void) => {
  try {
    fn();
  } catch (error) {
    return error as ValidationError;
  }
  throw new Error('expected a validation error');
};

describe('vault amount validation', () => {
  it('passes an amount within the balance', () => {
    expect(() =>
      validateVaultBalance(parseEther('1'), parseEther('1'), 'ETH'),
    ).not.toThrow();
  });

  it('marks an amount above the balance as a balance error', () => {
    const error = catchError(() =>
      validateVaultBalance(parseEther('2'), parseEther('1'), 'ETH'),
    );
    expect(error.field).toBe('amount');
    expect(error.message).toBe('Insufficient ETH balance');
    expect(error.payload).toEqual({ reason: 'balance' });
  });

  it('gives the vault limit in the details', () => {
    const error = catchError(() =>
      validateVaultCapacity(parseEther('6'), parseEther('5.123456'), 'ETH'),
    );
    expect(error.message).toBe('Exceeds vault capacity');
    expect(error.payload).toEqual({
      reason: 'capacity',
      details: 'The vault can accept up to 5.1234 ETH right now.',
    });
  });

  it('words the withdrawal limit for a withdrawal', () => {
    const error = catchError(() =>
      validateVaultCapacity(
        parseEther('6'),
        parseEther('5.5'),
        'GG',
        'withdraw',
      ),
    );
    expect(error.payload).toEqual({
      reason: 'capacity',
      details: 'You can withdraw up to 5.5 GG right now.',
    });
  });

  it('gives the exact minimum in the details', () => {
    const error = catchError(() =>
      validateVaultMin(1n, parseEther('0.00012345'), 'GG'),
    );
    expect(error.message).toBe('Amount too small');
    expect(error.payload).toEqual({
      reason: 'min',
      details: 'Minimum amount is 0.00012345 GG.',
    });
  });

  it('passes the minimum itself', () => {
    expect(() => validateVaultMin(100n, 100n, 'GG')).not.toThrow();
  });
});
