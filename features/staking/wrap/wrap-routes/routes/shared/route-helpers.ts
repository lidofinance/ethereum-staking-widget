import { getPrettyChainName } from 'modules/web3';

import { errorTexts } from '../../../../utils';

import type { WrapPublicEnvironment, WrapRoutePair } from '../../types';

type L2UnavailableReasonArgs = WrapRoutePair & WrapPublicEnvironment;

/** an L2 route's block reason: Ledger Live without the L2 flag */
export const l2UnavailableReason = ({
  tokenIn,
  isLedgerLiveL2Blocked,
}: L2UnavailableReasonArgs) =>
  isLedgerLiveL2Blocked
    ? errorTexts.wrap.form.ledgerLiveUnavailable(
        getPrettyChainName(tokenIn.chainId),
      )
    : null;
