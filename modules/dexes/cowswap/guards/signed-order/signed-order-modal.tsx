import { useId, useState } from 'react';
import {
  Body,
  Button,
  Checkbox,
  Modal,
  Stack,
  TxStatus,
} from '@lidofinance/lido-app-ui';

import {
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

type MismatchContentProps = {
  titleId: string;
  onSubmitAnyway: () => void;
};

const MismatchContent = ({ titleId, onSubmitAnyway }: MismatchContentProps) => {
  const [isRiskAccepted, setIsRiskAccepted] = useState(false);

  return (
    <TxStatus
      role="alert"
      status="warning"
      title={<span id={titleId}>{ORDER_MISMATCH_TITLE}</span>}
      message={
        <Stack gap={12} align="center">
          <Body color="secondary">{ORDER_MISMATCH_TEXT}</Body>
          <Body color="secondary">{ORDER_MISMATCH_RISK_TEXT}</Body>
        </Stack>
      }
      footer={
        <Stack gap={24}>
          <Checkbox
            checked={isRiskAccepted}
            onChange={(event) => setIsRiskAccepted(event.target.checked)}
            label={ORDER_MISMATCH_CONSENT_TEXT}
            data-testid="signedOrderConsent"
          />
          <Button
            fullWidth
            disabled={!isRiskAccepted}
            onClick={onSubmitAnyway}
            data-testid="signedOrderSubmitAnyway"
          >
            {ORDER_MISMATCH_SUBMIT_BUTTON}
          </Button>
        </Stack>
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
  const titleId = useId();

  return (
    <Modal
      dismissible
      withOverlay
      open={open}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      {stage === 'mismatch' && (
        <MismatchContent
          key={showId}
          titleId={titleId}
          onSubmitAnyway={onSubmitAnyway}
        />
      )}
      {stage === 'unverified' && (
        <TxStatus
          role="alert"
          status="error"
          title={<span id={titleId}>{ORDER_UNVERIFIED_TITLE}</span>}
          message={<Body color="secondary">{ORDER_UNVERIFIED_TEXT}</Body>}
          footer={
            <Button fullWidth onClick={onRetry} data-testid="signedOrderRetry">
              {ORDER_UNVERIFIED_RETRY_BUTTON}
            </Button>
          }
        />
      )}
      {stage === 'verifying' && (
        <TxStatus
          role="status"
          status="loading"
          title={<span id={titleId}>{ORDER_VERIFYING_TITLE}</span>}
          message={<Body color="secondary">{ORDER_VERIFYING_TEXT}</Body>}
        />
      )}
    </Modal>
  );
};
