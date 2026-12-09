import type { SignedTypedDataCheck } from '../tx';

export type SignedOrderModalControls = {
  // resolves true on "Try again", false once the modal is closed
  askToRetry: () => Promise<boolean>;
  // resolves false once the modal is closed while the check runs
  showVerifying: () => Promise<boolean>;
  // resolves true on "Continue anyway", false once the modal is closed
  askToSubmitAnyway: () => Promise<boolean>;
  close: () => void;
};

export type SignedOrderCheckOutcome = 'valid' | 'mismatch' | 'cancelled';

// a check the RPC failed is repeated on the user's request, the signature is never asked again;
// the modal stays open on a mismatch for the caller to ask about it
export const verifyWithRetry = async (
  verify: () => Promise<SignedTypedDataCheck>,
  modal: SignedOrderModalControls,
): Promise<SignedOrderCheckOutcome> => {
  let check: SignedTypedDataCheck | 'cancelled' = await verify();

  while (check === 'unverified') {
    if (!(await modal.askToRetry())) return 'cancelled';
    check = await Promise.race([
      verify(),
      modal.showVerifying().then(() => 'cancelled' as const),
    ]);
  }

  if (check !== 'mismatch') modal.close();
  return check;
};
