import { MessageBox, TextLink } from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { FormatToken } from 'shared/formatters';

import { LEND_DATA_UNAVAILABLE } from '../utils/format';

import type { BorrowPreview } from './borrow-preview';

type BorrowNoticesProps = {
  preview: BorrowPreview;
  token: string;
  loanDecimals: number;
  /** what the market has to lend now; undefined until it is read */
  liquidity: bigint | undefined;
  /** opens the form that supplies collateral */
  onSupplyCollateral: () => void;
};

/** what limits the loan, and how the loan is given */
export const BorrowNotices = ({
  preview: { overReason, isHeldByLiquidity, isHeldByActivation },
  token,
  loanDecimals,
  liquidity,
  onSupplyCollateral,
}: BorrowNoticesProps) => {
  const supplyLink = (
    <TextLink size="inherit" onClick={onSupplyCollateral}>
      Supply
    </TextLink>
  );

  return (
    <>
      {isHeldByLiquidity && (
        <MessageBox
          variant="warning"
          data-testid="lend-borrow-liquidity-notice"
        >
          Limited by available liquidity. Only{' '}
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            amount={liquidity}
            symbol={token}
            decimals={loanDecimals}
          />{' '}
          can be borrowed right now, since the rest is currently borrowed.
        </MessageBox>
      )}
      {(overReason === 'belowActivation' || isHeldByActivation) && (
        <MessageBox variant="error" data-testid="lend-borrow-capacity-notice">
          Your active collateral is below the activation minimum, so you can’t
          borrow against it. {supplyLink} more collateral. Once it matures, you
          can borrow again.
        </MessageBox>
      )}
      {overReason === 'capacity' && !isHeldByActivation && (
        <MessageBox variant="error" data-testid="lend-borrow-capacity-notice">
          Borrow amount exceeds the borrowing capacity of your collateral.{' '}
          {supplyLink} additional collateral or reduce the amount you want to
          borrow.
        </MessageBox>
      )}
      {token === TOKEN_SYMBOLS.eth && (
        <MessageBox>
          You receive native ETH — the WETH is unwrapped for you as part of this
          transaction.
        </MessageBox>
      )}
    </>
  );
};
