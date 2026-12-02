import {
  Caption,
  Description,
  EmptyState,
  Modal,
  TextLink,
} from '@lidofinance/lido-app-ui';
import { LIDO_CONTRACT_NAMES } from '@lidofinance/lido-ethereum-sdk/common';

import { useContractAddress, useDappStatus } from 'modules/web3';
import { getNFTUrl } from 'utils';

import { ConnectButton, formatTokenAmount } from '../../utils';

import { useClaim } from './claim-context';
import { PendingRow, ReadyRow } from './request-row';
import {
  ModalContent,
  RowList,
  Section,
  SectionHeader,
  Sections,
} from './styles';

/**
 * The account's requests: pending with estimates, ready ones to pick (up to
 * the max, picked on open) and claim in one tx. While a claim is on its way
 * it shows what it claims, and nothing can be picked
 */
export const WithdrawalRequestsModal = () => {
  const { chainId } = useDappStatus();
  const { data: queueAddress } = useContractAddress(
    LIDO_CONTRACT_NAMES.withdrawalQueue,
  );
  const {
    requests,
    maxCount,
    selection,
    isSelectable,
    isAllSelected,
    toClaim,
    claimAmount,
    isClaiming,
    canSubmit,
    isModalOpen,
    closeModal,
    toggle,
    toggleAll,
    submit,
  } = useClaim();

  if (!requests) return null;
  const { pendingRequests: pending, sortedClaimableRequests: ready } = requests;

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
    >
      {total === 0 ? (
        <EmptyState
          title="No withdrawal requests"
          description="Requests you submit appear here."
        />
      ) : (
        <ModalContent>
          <Sections>
            {pending.length > 0 && (
              <Section aria-label="Pending requests">
                {hasBoth && (
                  <SectionHeader>
                    <Caption as="h3" color="tertiary">
                      Pending requests
                    </Caption>
                  </SectionHeader>
                )}
                <RowList>
                  {pending.map((request) => (
                    <li key={request.stringId}>
                      <PendingRow
                        request={request}
                        chainId={chainId}
                        nftUrl={nftUrlOf(request.stringId)}
                      />
                    </li>
                  ))}
                </RowList>
              </Section>
            )}

            {ready.length > 0 && (
              <Section aria-label="Requests ready to claim">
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
                      <li key={request.stringId}>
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
                      </li>
                    );
                  })}
                </RowList>
              </Section>
            )}
          </Sections>

          {ready.length > 0 && (
            // "Switch Network" until the wallet is on the requests' chain
            <ConnectButton
              loading={isClaiming}
              disabled={!canSubmit}
              onClick={submit}
            >
              {toClaim.length > 0
                ? `Claim ${formatTokenAmount('ETH', claimAmount)}`
                : 'Select a request'}
            </ConnectButton>
          )}
        </ModalContent>
      )}
    </Modal>
  );
};
