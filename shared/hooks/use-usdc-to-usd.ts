import { TOKEN_DECIMALS } from 'consts/tokens';
import { useStableToUsd } from 'shared/hooks/use-stable-to-usd';

export const useUsdcToUsd = (amount?: bigint) => {
  const { stableAmount: usdcAmount, usdAmount } = useStableToUsd(
    amount,
    TOKEN_DECIMALS.usdc,
  );

  return {
    usdcAmount,
    usdAmount,
  };
};
