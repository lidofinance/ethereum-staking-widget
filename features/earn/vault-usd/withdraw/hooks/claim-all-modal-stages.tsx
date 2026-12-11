import { Description, Stack } from '@lidofinance/lido-app-ui';

import {
  AWAITING_BLOCK_CONFIRMATION,
  TransactionLink,
  TxAmount,
  type ModalDispatchers,
} from 'shared/transaction-stage-modal';
import { getTokenDecimals } from 'utils/token-decimals';

import { ClaimAmounts } from '../../components/withdraw-claim-amounts';

import type { Hash } from 'viem';
import type { TokenClaim } from '../claim-all-utils';

// a claimed token needs no label: the title and its tx link say it
const STATUS_LABELS: Record<TokenClaim['status'], string | null> = {
  'not-started': 'Not started',
  // a deliberate choice, not a fault to flag in red
  rejected: 'Rejected in wallet',
  submitted: 'Awaiting multisig approval',
  claimed: null,
  failed: 'Failed',
};

type ClaimResultProps = {
  claim: TokenClaim;
  chainId: number;
};

const ClaimResult = ({ claim, chainId }: ClaimResultProps) => {
  const label = STATUS_LABELS[claim.status];
  return (
    <Stack gap={4} align="center">
      <TxAmount
        amount={claim.amount}
        symbol={claim.token}
        decimals={getTokenDecimals(claim.token)}
      />
      {(label || claim.txHash) && (
        <Stack direction="row" gap={8} align="center" justify="center" wrap>
          {label && (
            <Description
              as="span"
              color={claim.status === 'failed' ? 'error' : 'secondary'}
            >
              {label}
            </Description>
          )}
          {claim.txHash && (
            <TransactionLink
              txId={claim.txHash}
              chainId={chainId}
              isAA={false}
            />
          )}
        </Stack>
      )}
    </Stack>
  );
};

const titleOf = (claims: TokenClaim[]) => {
  if (claims.every(({ status }) => status === 'claimed'))
    return 'Claim complete';
  if (claims.some(({ status }) => status === 'claimed')) {
    return 'Some withdrawals have been claimed';
  }
  return 'Withdrawals have not been claimed';
};

type ClaimAllModalStagesArgs = {
  dispatch: ModalDispatchers['dispatchTransactionModal'];
  /** where the tx links point */
  chainId: number;
};

/**
 * The stages of a claim of every payout token. Partial results do not fit
 * txFlowModalStages: the result lists each token's outcome.
 */
export const claimAllModalStages = ({
  dispatch,
  chainId,
}: ClaimAllModalStagesArgs) => ({
  sign: (claims: TokenClaim[], step?: string) =>
    dispatch({
      type: 'loading',
      title: 'You are claiming',
      subTitle: <ClaimAmounts amounts={claims} />,
      description: step ?? 'Proceed in your wallet',
    }),

  pending: (
    claims: TokenClaim[],
    txHash?: Hash,
    isAA?: boolean,
    step?: string,
  ) =>
    dispatch({
      type: 'loading',
      title: 'Claiming in progress',
      subTitle: <ClaimAmounts amounts={claims} />,
      description: step ?? AWAITING_BLOCK_CONFIRMATION,
      bottomCTA: txHash && (
        <TransactionLink txId={txHash} chainId={chainId} isAA={!!isAA} />
      ),
    }),

  multisig: () =>
    dispatch({
      type: 'success',
      title: 'Claim proposed',
      description: 'Confirm the transaction in your multisig wallet',
    }),

  result: (
    claims: TokenClaim[],
    options: { callId?: string; error?: string } = {},
  ) => {
    const allClaimed = claims.every(({ status }) => status === 'claimed');
    dispatch({
      type: allClaimed ? 'success' : 'error',
      title: titleOf(claims),
      description: (
        <Stack gap={12} align="center">
          {claims.map((claim) => (
            <ClaimResult key={claim.token} claim={claim} chainId={chainId} />
          ))}
          {options.error && <span>{options.error}</span>}
        </Stack>
      ),
      // an AA batch with an unclaimed token: the wallet shows what happened
      bottomCTA: options.callId && !allClaimed && (
        <TransactionLink txId={options.callId} chainId={chainId} isAA />
      ),
    });
  },
});
