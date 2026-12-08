import { QuoteMismatchError } from 'modules/web3';

import { errorTexts } from '../error-texts';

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
    throw new QuoteMismatchError(errorTexts.general.modal.quoteChanged());
  return fresh;
};
