import { useState } from 'react';
import { Button, Checkbox, Divider, Modal } from '@lidofinance/lido-ui';
import styled from 'styled-components';

import {
  BottomButtons,
  DescriptionText,
  StageIconFail,
  StageIconLoader,
  StageIconWarning,
  TransactionModalContent,
} from 'shared/transaction-modal';

import {
  ORDER_MISMATCH_CANCEL_BUTTON,
  ORDER_MISMATCH_CONSENT_TEXT,
  ORDER_MISMATCH_RISK_TEXT,
  ORDER_MISMATCH_SUBMIT_BUTTON,
  ORDER_MISMATCH_TEXT,
  ORDER_MISMATCH_TITLE,
  ORDER_UNVERIFIED_RETRY_BUTTON,
  ORDER_UNVERIFIED_TEXT,
  ORDER_UNVERIFIED_TITLE,
  ORDER_VERIFYING_TEXT,
  ORDER_VERIFYING_TITLE,
} from './consts';

import type { SignedOrderModalState } from './use-signed-order-modal';

const Paragraphs = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spaceMap.sm}px;
`;

const ConsentRow = styled.div`
  margin-top: ${({ theme }) => theme.spaceMap.lg}px;
  text-align: left;

  // lido-ui Checkbox icon has no hook and shrinks next to a two-line label
  svg {
    flex-shrink: 0;
  }
`;

const SingleButton = styled.div`
  margin-top: ${({ theme }) => theme.spaceMap.xl}px;
`;

type MismatchContentProps = {
  onCancel: () => void;
  onSubmitAnyway: () => void;
};

const MismatchContent = ({
  onCancel,
  onSubmitAnyway,
}: MismatchContentProps) => {
  const [isRiskAccepted, setIsRiskAccepted] = useState(false);

  return (
    <TransactionModalContent
      icon={<StageIconWarning />}
      title={ORDER_MISMATCH_TITLE}
      description={
        <>
          <Paragraphs>
            <DescriptionText>{ORDER_MISMATCH_TEXT}</DescriptionText>
            <DescriptionText>{ORDER_MISMATCH_RISK_TEXT}</DescriptionText>
          </Paragraphs>
          <Divider indents="lg" />
          <ConsentRow>
            <Checkbox
              checked={isRiskAccepted}
              onChange={(event) => setIsRiskAccepted(event.target.checked)}
              label={ORDER_MISMATCH_CONSENT_TEXT}
              data-testid="signedOrderConsent"
            />
          </ConsentRow>
        </>
      }
      footer={
        <BottomButtons>
          <Button
            fullwidth
            size="sm"
            variant="outlined"
            onClick={onCancel}
            data-testid="signedOrderCancel"
          >
            {ORDER_MISMATCH_CANCEL_BUTTON}
          </Button>
          <Button
            fullwidth
            size="sm"
            disabled={!isRiskAccepted}
            onClick={onSubmitAnyway}
            data-testid="signedOrderSubmitAnyway"
          >
            {ORDER_MISMATCH_SUBMIT_BUTTON}
          </Button>
        </BottomButtons>
      }
    />
  );
};

type SignedOrderModalProps = {
  state: SignedOrderModalState;
  onClose: () => void;
  onRetry: () => void;
  onSubmitAnyway: () => void;
};

export const SignedOrderModal = ({
  state,
  onClose,
  onRetry,
  onSubmitAnyway,
}: SignedOrderModalProps) => {
  const { open, stage, showId } = state;

  return (
    <Modal open={open} onClose={onClose}>
      {stage === 'mismatch' && (
        <MismatchContent
          key={showId}
          onCancel={onClose}
          onSubmitAnyway={onSubmitAnyway}
        />
      )}
      {stage === 'unverified' && (
        <TransactionModalContent
          icon={<StageIconFail />}
          title={ORDER_UNVERIFIED_TITLE}
          description={ORDER_UNVERIFIED_TEXT}
          footer={
            <SingleButton>
              <Button
                fullwidth
                size="sm"
                onClick={onRetry}
                data-testid="signedOrderRetry"
              >
                {ORDER_UNVERIFIED_RETRY_BUTTON}
              </Button>
            </SingleButton>
          }
        />
      )}
      {stage === 'verifying' && (
        <TransactionModalContent
          icon={<StageIconLoader showLedger={false} />}
          title={ORDER_VERIFYING_TITLE}
          description={ORDER_VERIFYING_TEXT}
          footer={
            <SingleButton>
              <Button fullwidth size="sm" loading />
            </SingleButton>
          }
        />
      )}
    </Modal>
  );
};
