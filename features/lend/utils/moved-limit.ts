// The debt grows with every block, so a limit read at the send is a little
// under the one the form showed. This much is taken as the same limit.
const LIMIT_DRIFT_DIVISOR = 10_000n;

/**
 * The amount to send when the limit may have moved since the form showed
 * it: the shown amount, never more. A limit a little under it gives the
 * whole limit; one further under gives none.
 */
export const fitToMovedLimit = (shownAmount: bigint, limit: bigint) => {
  if (shownAmount <= limit) return shownAmount;
  return shownAmount - limit <= shownAmount / LIMIT_DRIFT_DIVISOR
    ? limit
    : undefined;
};
