import { generalErrorTexts } from 'shared/error-texts';

import { QuoteMismatchError } from '../utils/errors';

type AmountOutQuote = { amountOut: bigint };

type QuotedSubmission<TQuote extends AmountOutQuote> = {
  quote: TQuote;
  refreshQuote: () => Promise<TQuote>;
};

/** stops when the fresh quote is worse than the one the user saw; returns it */
export const verifyQuote = async <TQuote extends AmountOutQuote>({
  quote,
  refreshQuote,
}: QuotedSubmission<TQuote>): Promise<TQuote> => {
  const fresh = await refreshQuote();
  if (fresh.amountOut < quote.amountOut)
    throw new QuoteMismatchError(generalErrorTexts.modal.quoteChanged());
  return fresh;
};
