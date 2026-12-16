import { getPrettyChainName } from 'modules/web3';

import { errorTexts } from '../../../../utils';

import type { WrapPublicEnvironment, WrapRoutePair } from '../../types';

type GetL2UnavailableReasonArgs = WrapRoutePair & WrapPublicEnvironment;

/** an L2 route's block reason: Ledger Live without the L2 flag */
export const getL2UnavailableReason = ({
  tokenIn,
  isLedgerLiveL2Blocked,
}: GetL2UnavailableReasonArgs) =>
  isLedgerLiveL2Blocked
    ? errorTexts.wrap.form.ledgerLiveUnavailable(
        getPrettyChainName(tokenIn.chainId),
      )
    : null;
