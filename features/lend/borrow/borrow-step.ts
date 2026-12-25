/** the screens of the borrow modal the user moves between */
export type BorrowStep = 'education' | 'withdrawalEducation' | 'borrow';

/** what the modal shows: a screen, or the state of the position read */
export type BorrowView = BorrowStep | 'loading' | 'error';

type BorrowViewArgs = {
  /** the step the user went to; none until then */
  chosenStep: BorrowStep | undefined;
  /** false until the position is read */
  isPositionRead: boolean;
  hasPositionError: boolean;
  /** undefined when the position does not tell its parts */
  activeCollateral: bigint | undefined;
};

/**
 * The screen of the borrow modal. An account without matured collateral
 * first sees how borrowing works. A position that is not known shows the
 * form, which holds until it is: the first screens are not for a borrower.
 */
export const getBorrowView = ({
  chosenStep,
  isPositionRead,
  hasPositionError,
  activeCollateral,
}: BorrowViewArgs): BorrowView => {
  if (chosenStep) return chosenStep;
  if (!isPositionRead) return hasPositionError ? 'error' : 'loading';
  return activeCollateral === 0n ? 'education' : 'borrow';
};
