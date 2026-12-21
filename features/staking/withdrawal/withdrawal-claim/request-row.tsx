import {
  Body,
  Description,
  IconCheck,
  IconEtherscan,
  IconHourglass,
  Tag,
} from '@lidofinance/lido-app-ui';

import { FormatToken } from 'shared/formatters';
import { formatBlockchainTimestamp } from 'utils/format-blockchain-timestamp';
import { TokenChainIcon } from 'shared/components/token-chain-icon';
import { formatTokenAmount } from 'shared/formatters';

import {
  formatTimestamp,
  type RequestStatusClaimable,
  type RequestStatusPending,
} from '../requests';
import {
  EtherscanLink,
  Row,
  RowAmount,
  RowMain,
  RowMeta,
  SelectionIndicator,
  SelectionInput,
} from './styles';

// "14 Nov 2026 9:41", in the user's time zone
const formatRequestedAt = (timestamp: bigint) => {
  const date = new Date(Number(timestamp) * 1000);
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${formatBlockchainTimestamp(timestamp)} ${date.getHours()}:${minutes}`;
};

type RequestSummaryProps = {
  amount: bigint;
  timestamp: bigint;
  chainId: number;
  /** the request's NFT on the explorer; none on chains without one */
  nftUrl: string;
};

const RequestSummary = ({
  amount,
  timestamp,
  chainId,
  nftUrl,
}: RequestSummaryProps) => (
  <RowMain>
    <RowAmount>
      <TokenChainIcon token="ETH" chainId={chainId} size={24} />
      <Body as="span" weight="semibold" data-testid="requestAmount">
        <FormatToken amount={amount} symbol="ETH" />
      </Body>
    </RowAmount>
    <RowMeta>
      <Description as="span" color="tertiary">
        Requested {formatRequestedAt(timestamp)}
      </Description>
      {nftUrl && (
        <EtherscanLink
          data-testid="requestNftLink"
          href={nftUrl}
          target="_blank"
          rel="noopener noreferrer"
          // a link in a label does not toggle it: the browser skips that
          aria-label="View the request NFT on Etherscan"
        >
          <IconEtherscan width={16} height={16} aria-hidden />
        </EtherscanLink>
      )}
    </RowMeta>
  </RowMain>
);

type PendingRowProps = {
  request: RequestStatusPending;
  chainId: number;
  nftUrl: string;
};

export const PendingRow = ({ request, chainId, nftUrl }: PendingRowProps) => (
  <Row data-testid="request-item">
    <RequestSummary
      amount={request.expectedEth}
      timestamp={request.timestamp}
      chainId={chainId}
      nftUrl={nftUrl}
    />
    <Tag
      icon={<IconHourglass width={16} height={16} aria-hidden />}
      dataTestId={{ root: 'requestStatus' }}
    >
      {/* a past estimate reads "Pending" */}
      {request.finalizationAt
        ? formatTimestamp(request.finalizationAt)
        : 'Pending'}
    </Tag>
  </Row>
);

type ReadyRowProps = {
  request: RequestStatusClaimable;
  chainId: number;
  nftUrl: string;
  /** a checkbox when there is a choice: with one request there is none */
  selection?: {
    isSelected: boolean;
    /** the per-transaction max is reached and this one is not in it */
    isDisabled: boolean;
    onToggle: () => void;
  };
};

export const ReadyRow = ({
  request,
  chainId,
  nftUrl,
  selection,
}: ReadyRowProps) => {
  const summary = (
    <>
      <RequestSummary
        amount={request.claimableEth}
        timestamp={request.timestamp}
        chainId={chainId}
        nftUrl={nftUrl}
      />
      <Tag variant="success" dataTestId={{ root: 'requestStatus' }}>
        Ready to claim
      </Tag>
    </>
  );

  if (!selection) return <Row data-testid="request-item">{summary}</Row>;

  const { isSelected, isDisabled, onToggle } = selection;
  return (
    <Row
      as="label"
      data-testid="request-item"
      data-selectable
      data-selected={isSelected || undefined}
      data-disabled={isDisabled || undefined}
    >
      {summary}
      <SelectionIndicator data-checked={isSelected || undefined}>
        {isSelected && <IconCheck width={16} height={16} aria-hidden />}
        <SelectionInput
          type="checkbox"
          data-testid="requestCheckbox"
          checked={isSelected}
          disabled={isDisabled}
          onChange={onToggle}
          // same-amount requests apart: by their date
          aria-label={`Claim ${formatTokenAmount('ETH', request.claimableEth)}, requested ${formatRequestedAt(request.timestamp)}`}
        />
      </SelectionIndicator>
    </Row>
  );
};
