// amounts below this value are shown in full
const SHORTENED_NUMBER_MIN = 1_000;

type ShortenedTokenAmountArgs = {
  // the full decimal amount
  actual: string;
  // the amount cut to the shown digits
  trimmed: string;
  fallback: string;
};

/** "1.2K" from a thousand up, the trimmed amount below */
export const getShortenedTokenAmount = ({
  actual,
  trimmed,
  fallback,
}: ShortenedTokenAmountArgs) => {
  const amount = Number(actual);
  return amount >= SHORTENED_NUMBER_MIN
    ? getShortenedNumber(amount, fallback)
    : trimmed;
};

export const getShortenedNumber = (amount: number, fallback: string) => {
  if (!amount) return fallback;

  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  } else if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  } else if (amount >= SHORTENED_NUMBER_MIN) {
    return `${(amount / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${amount.toFixed(0).replace(/\.0$/, '')}`;
};
