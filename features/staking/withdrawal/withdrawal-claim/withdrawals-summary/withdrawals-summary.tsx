import { Divider, Typography } from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';
import { Collapse } from 'shared/motion';

import { formatTimestamp, type WithdrawalRequests } from '../../requests';
import { useClaim } from '../claim-context';
import { ArrowButton, ArrowRight, ClaimLink, WithdrawalsRow } from './styles';

import type { ReactNode } from 'react';

type Summary = {
  text: ReactNode;
  action?: string;
};

// formatTimestamp reads a past estimate as plain "Pending": nothing to add then
const formatEstimate = (finalizationAt: string | null) =>
  finalizationAt && Date.parse(finalizationAt) > Date.now()
    ? formatTimestamp(finalizationAt)
    : null;

// ready requests win over pending ones: claiming is what the user can do now
const getSummary = (requests: WithdrawalRequests): Summary | null => {
  const { readyCount, pendingCount } = requests;

  if (readyCount > 0) {
    const amount = (
      <FormatToken amount={requests.claimableAmountOfETH} symbol="ETH" />
    );

    if (pendingCount > 0) {
      const total = readyCount + pendingCount;
      return {
        text: (
          <>
            {readyCount} of {total} requests ready: {amount}.
          </>
        ),
        action: 'Claim',
      };
    }

    if (readyCount === 1) {
      return { text: <>{amount} withdrawal ready.</>, action: 'Claim' };
    }

    return { text: <>All requests ready: {amount}.</>, action: 'Claim' };
  }

  if (pendingCount > 0) {
    const amount = (
      <FormatToken amount={requests.pendingAmountOfStETH} symbol="ETH" />
    );

    if (pendingCount > 1) {
      return {
        text: (
          <>
            {amount} across {pendingCount} pending requests.
          </>
        ),
      };
    }

    const estimate = formatEstimate(requests.maxFinalizationAt);
    return {
      text: (
        <>
          {amount} withdrawing.{estimate && <> Ready in {estimate}</>}
        </>
      ),
    };
  }

  return null;
};

export const WithdrawalsSummary = () => {
  const { requests: data, openModal, claimAll, canClaimAll } = useClaim();

  const summary = data ? getSummary(data) : null;

  return (
    <Collapse open={!!summary}>
      <Divider />

      <WithdrawalsRow>
        <Typography
          as="span"
          variant="description"
          color="secondary"
          data-testid="withdrawalsSummary"
        >
          {summary?.text}{' '}
          {summary?.action && (
            <ClaimLink
              // the modal's submit with every ready request picked
              onClick={claimAll}
              disabled={!canClaimAll}
              variant="primary"
              dataTestId={{ root: 'claimAllBtn' }}
            >
              <Typography as="span" weight="bold">
                {summary.action}
              </Typography>
            </ClaimLink>
          )}
        </Typography>
        <ArrowButton
          onClick={openModal}
          type="button"
          aria-label="Withdrawal requests"
          data-testid="withdrawalRequestsBtn"
          tabIndex={summary ? 0 : -1}
        >
          <ArrowRight />
        </ArrowButton>
      </WithdrawalsRow>
    </Collapse>
  );
};
