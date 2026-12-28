const RATE_DECIMALS = 18;
const DISPLAY_DECIMALS = 4;
const DISPLAY_DIVISOR = 10n ** BigInt(RATE_DECIMALS - DISPLAY_DECIMALS);
const DISPLAY_SCALE = 10n ** BigInt(DISPLAY_DECIMALS);

// 18-decimal rate floored to 4 decimals
export const formatRate = (rate: bigint): string => {
  const scaled = rate / DISPLAY_DIVISOR;
  const integerPart = scaled / DISPLAY_SCALE;
  const fractionPart = (scaled % DISPLAY_SCALE)
    .toString()
    .padStart(DISPLAY_DECIMALS, '0');
  return `${integerPart}.${fractionPart}`;
};
