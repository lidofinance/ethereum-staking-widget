import { useId } from 'react';
import styled from 'styled-components';
import {
  Body,
  Button,
  Modal,
  Stack,
  Tag,
  Tooltip,
  TxStatus,
} from '@lidofinance/lido-app-ui';

import type { TradeGuardLevel } from './types';

// a dotted underline: hover or focus shows the tip
const HelpTipAnchor = styled.span`
  border-bottom: 1px dashed currentColor;
  cursor: help;
`;

export type SigningHelpTip = {
  label: string;
  text: string;
};

export type TradeGuardModalState = {
  open: boolean;
  level: TradeGuardLevel;
  messages: string[];
  oracleVerified: boolean;
  title?: string;
  helpTip?: SigningHelpTip;
};

export const MODAL_INITIAL_STATE: TradeGuardModalState = {
  open: false,
  level: 'safe',
  messages: [],
  oracleVerified: false,
};

type TradeGuardModalProps = {
  state: TradeGuardModalState;
  onClose: (result: boolean) => void;
};

const TITLE_TEXT: Record<string, string> = {
  blocked: 'Swap unavailable',
};

export const TradeGuardModal = ({ state, onClose }: TradeGuardModalProps) => {
  const { open, level, messages, oracleVerified, title, helpTip } = state;
  const titleId = useId();

  return (
    <Modal
      dismissible
      withOverlay
      open={open}
      aria-labelledby={titleId}
      onClose={() => onClose(false)}
    >
      <TxStatus
        role="alert"
        status="error"
        title={
          <span id={titleId}>
            {title ?? TITLE_TEXT[level] ?? TITLE_TEXT.blocked}
          </span>
        }
        message={
          <Stack gap={12} align="center">
            {oracleVerified && <Tag>Verified by Chainlink oracle</Tag>}
            {messages.map((message) => (
              <Body key={message} color="secondary">
                {message}
              </Body>
            ))}
            {helpTip && (
              <Tooltip content={helpTip.text} position="top">
                <Body as="span" color="secondary">
                  <HelpTipAnchor tabIndex={0}>{helpTip.label}</HelpTipAnchor>
                </Body>
              </Tooltip>
            )}
          </Stack>
        }
        footer={
          <Button fullWidth onClick={() => onClose(false)}>
            Close
          </Button>
        }
      />
    </Modal>
  );
};
