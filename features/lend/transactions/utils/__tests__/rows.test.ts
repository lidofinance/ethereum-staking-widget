import {
  LEND_FILTER_TYPES,
  LEND_TRANSACTION_TYPE_LABELS,
  getPageCount,
  getTransactionAccount,
  getTransactionTypeLabel,
  isCollateralTransaction,
} from '../rows';

import type { LendTransaction } from 'modules/lend';

const OWNER = '0x1111111111111111111111111111111111111111';
const CALLER = '0x2222222222222222222222222222222222222222';
const RECEIVER = '0x3333333333333333333333333333333333333333';

const coreRow: LendTransaction = {
  type: 'Borrow',
  blockTime: 1,
  assets: 1n,
  source: 'core',
  onBehalf: OWNER,
  caller: CALLER,
  receiver: RECEIVER,
};

describe('getTransactionTypeLabel', () => {
  it('names a supply as a lend and keeps an unknown action', () => {
    expect(getTransactionTypeLabel('Supply')).toBe('Lend');
    expect(getTransactionTypeLabel('WithdrawCollateral')).toBe(
      'Withdraw collateral',
    );
    expect(getTransactionTypeLabel('Settle')).toBe('Settle');
  });

  it('has a name for every type of the filter', () => {
    for (const type of LEND_FILTER_TYPES) {
      expect(LEND_TRANSACTION_TYPE_LABELS[type]).toBeDefined();
    }
  });
});

describe('isCollateralTransaction', () => {
  it('is true only for the two collateral actions', () => {
    expect(isCollateralTransaction('SupplyCollateral')).toBe(true);
    expect(isCollateralTransaction('WithdrawCollateral')).toBe(true);
    expect(isCollateralTransaction('Liquidate')).toBe(false);
    expect(isCollateralTransaction('Supply')).toBe(false);
  });
});

describe('getTransactionAccount', () => {
  it('is the account a core row acts for', () => {
    expect(getTransactionAccount(coreRow)).toBe(OWNER);
  });

  it('falls back to the caller, then to the receiver', () => {
    expect(getTransactionAccount({ ...coreRow, onBehalf: null })).toBe(CALLER);
    expect(
      getTransactionAccount({ ...coreRow, onBehalf: null, caller: null }),
    ).toBe(RECEIVER);
    expect(
      getTransactionAccount({
        ...coreRow,
        onBehalf: null,
        caller: null,
        receiver: null,
      }),
    ).toBeNull();
  });

  it('is the owner of a vault row', () => {
    expect(
      getTransactionAccount({
        type: 'Supply',
        blockTime: 1,
        assets: 1n,
        source: 'vault',
        owner: OWNER,
        sender: CALLER,
      }),
    ).toBe(OWNER);
  });
});

describe('getPageCount', () => {
  it('rounds up and is never zero', () => {
    expect(getPageCount(0, 10)).toBe(1);
    expect(getPageCount(10, 10)).toBe(1);
    expect(getPageCount(11, 10)).toBe(2);
    expect(getPageCount(298, 25)).toBe(12);
  });
});
