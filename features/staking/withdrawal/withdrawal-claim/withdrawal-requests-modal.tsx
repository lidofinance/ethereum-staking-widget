import {
  Caption,
  Description,
  EmptyState,
  Modal,
  Spinner,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { getContractAddress } from 'config/networks/contract-address';
import { CONTRACT_NAMES } from 'config/networks/networks-map';
import { getNFTUrl } from 'utils';
import { ConnectButton } from 'shared/wallet';
import { formatTokenAmount } from 'shared/formatters';

import { useRequestsChainId } from '../requests';
import { useClaim, type RequestsStatus } from './claim-context';
import { PendingRow, ReadyRow } from './request-row';
import {
  ClaimBar,
  ModalContent,
  RowItem,
  RowList,
  Section,
  SectionHeader,
  Sections,
} from './styles';

type UnreadRequestsProps = { status: Exclude<RequestsStatus, 'read'> };

// the requests are not read: what there is instead
const UnreadRequests = ({ status }: UnreadRequestsProps) => {
  const { claimDisabledReason } = useClaim();
  switch (status) {
    case 'off':
      return (
        <EmptyState
          title="Withdrawal requests are unavailable"
          description={claimDisabledReason}
        />
      );
    case 'loading':
      return (
        <EmptyState
          illustration={<Spinner size="lg" label="Loading requests" />}
        />
      );
    case 'failed':
      return (
        <EmptyState
          title="Requests could not be loaded"
          description="Try again later."
        />
      );
    case 'noAccount':
      return (
        <EmptyState
          title="Connect your wallet"
          description="Your withdrawal requests appear here."
          action={<ConnectButton />}
        />
      );
  }
};

/**
 * The account's requests: pending with estimates, ready ones to pick (up to
 * the max, picked on open) and claim in one tx. While a claim is on its way
 * it shows what it claims, and nothing can be picked
 */
export const WithdrawalRequestsModal = () => {
  const chainId = useRequestsChainId();
  // the queue of the requests' chain, whatever chain the wallet is on
  const queueAddress = getContractAddress(
    chainId,
    CONTRACT_NAMES.withdrawalQueue,
  );
  const {
    requests,
    requestsStatus,
    maxCount,
    selection,
    isSelectable,
    isAllSelected,
    toClaim,
    claimAmount,
    isClaiming,
    canSubmit,
    claimDisabledReason,
    isModalOpen,
    closeModal,
    toggle,
    toggleAll,
    submit,
  } = useClaim();

  const pending = requests?.pendingRequests ?? [];
  const ready = requests?.sortedClaimableRequests ?? [];
  const nftUrlOf = (stringId: string) =>
    getNFTUrl(stringId, queueAddress, chainId);
  const hasBoth = pending.length > 0 && ready.length > 0;
  const total = pending.length + ready.length;

  return (
    <Modal
      dismissible
      withOverlay
      open={isModalOpen}
      onClose={closeModal}
      title={total === 1 ? 'Withdrawal request' : 'Withdrawal requests'}
      dataTestId={{
        root: 'withdrawalRequestsModal',
        closeButton: 'withdrawalRequestsCloseBtn',
      }}
    >
      {requestsStatus !== 'read' ? (
        <UnreadRequests status={requestsStatus} />
      ) : total === 0 ? (
        <EmptyState
          title="No withdrawal requests"
          description="Requests you submit appear here."
        />
      ) : (
        <ModalContent>
          <Sections data-testid="claimList">
            {pending.length > 0 && (
              <Section
                aria-label="Pending requests"
                data-testid="pendingSection"
              >
                {hasBoth && (
                  <SectionHeader>
                    <Caption as="h3" color="tertiary">
                      Pending requests
                    </Caption>
                  </SectionHeader>
                )}
                <RowList>
                  {pending.map((request) => (
                    <RowItem
                      key={request.stringId}
                      data-testid={`request-${request.stringId}`}
                    >
                      <PendingRow
                        request={request}
                        chainId={chainId}
                        nftUrl={nftUrlOf(request.stringId)}
                      />
                    </RowItem>
                  ))}
                </RowList>
              </Section>
            )}

            {ready.length > 0 && (
              <Section
                aria-label="Requests ready to claim"
                data-testid="readySection"
              >
                {(hasBoth || isSelectable) && (
                  <SectionHeader>
                    <Caption as="h3" color="tertiary">
                      Requests ready to claim
                    </Caption>
                    {isSelectable && (
                      <Description as="span">
                        <TextLink
                          size="inherit"
                          disabled={isClaiming}
                          onClick={toggleAll}
                          dataTestId={{
                            root: isAllSelected
                              ? 'clearAllBtn'
                              : 'selectAllBtn',
                          }}
                        >
                          {isAllSelected ? 'Clear all' : 'Select all'}
                        </TextLink>
                      </Description>
                    )}
                  </SectionHeader>
                )}
                {ready.length > maxCount && (
                  <Description as="p" color="secondary">
                    Up to {maxCount} requests per transaction
                  </Description>
                )}
                <RowList>
                  {ready.map((request) => {
                    const isSelected = selection.has(request.stringId);
                    return (
                      <RowItem
                        key={request.stringId}
                        data-testid={`request-${request.stringId}`}
                      >
                        <ReadyRow
                          request={request}
                          chainId={chainId}
                          nftUrl={nftUrlOf(request.stringId)}
                          selection={
                            isSelectable
                              ? {
                                  isSelected,
                                  isDisabled:
                                    isClaiming ||
                                    (!isSelected && selection.size >= maxCount),
                                  onToggle: () => toggle(request.stringId),
                                }
                              : undefined
                          }
                        />
                      </RowItem>
                    );
                  })}
                </RowList>
              </Section>
            )}
          </Sections>

          {ready.length > 0 && (
            <ClaimBar>
              {/* "Switch to <chain>" until the wallet is on the requests' chain */}
              <ConnectButton
                chainId={chainId}
                data-testid="claimButton"
                loading={isClaiming}
                disabled={!canSubmit}
                onClick={submit}
              >
                {claimDisabledReason ??
                  (toClaim.length > 0
                    ? `Claim ${formatTokenAmount('ETH', claimAmount)}`
                    : 'Select a request')}
              </ConnectButton>
            </ClaimBar>
          )}
        </ModalContent>
      )}
    </Modal>
  );
};
