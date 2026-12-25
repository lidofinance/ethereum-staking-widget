import { getBorrowView } from '../borrow-step';

const read = {
  chosenStep: undefined,
  isPositionRead: true,
  hasPositionError: false,
  activeCollateral: 10n,
};

describe('getBorrowView', () => {
  it('shows the form to an account with matured collateral', () => {
    expect(getBorrowView(read)).toBe('borrow');
  });

  it('shows how borrowing works to an account without it', () => {
    expect(getBorrowView({ ...read, activeCollateral: 0n })).toBe('education');
  });

  it('keeps the step the user went to, whatever the position says', () => {
    expect(getBorrowView({ ...read, chosenStep: 'withdrawalEducation' })).toBe(
      'withdrawalEducation',
    );
    expect(
      getBorrowView({ ...read, chosenStep: 'borrow', activeCollateral: 0n }),
    ).toBe('borrow');
    expect(
      getBorrowView({ ...read, chosenStep: 'borrow', isPositionRead: false }),
    ).toBe('borrow');
  });

  it('waits for the position, and says when it cannot be read', () => {
    const unread = {
      ...read,
      isPositionRead: false,
      activeCollateral: undefined,
    };

    expect(getBorrowView(unread)).toBe('loading');
    expect(getBorrowView({ ...unread, hasPositionError: true })).toBe('error');
  });

  it('shows the form, not the first screen, when the parts are not known', () => {
    expect(getBorrowView({ ...read, activeCollateral: undefined })).toBe(
      'borrow',
    );
  });
});
