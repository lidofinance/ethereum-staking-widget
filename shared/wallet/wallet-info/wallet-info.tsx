import {
  Button,
  Copy,
  H3,
  Hex,
  IconButton,
  IconCross,
  IconEtherscan,
  Identicon,
  Popover,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';
import { useDisconnect } from 'reef-knot';

import { config } from 'config';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { useDappStatus } from 'modules/web3';
import { getEtherscanAddressLink } from 'utils/etherscan';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import type { RefObject } from 'react';

// the design's card: modal-like padding and radius, no overlay
const CARD_STYLE = {
  padding: 'var(--lido-app-ui-space-32)',
  borderRadius: 'var(--lido-app-ui-border-radius-xl)',
};

type WalletInfoProps = {
  open: boolean;
  onClose: () => void;
  /** the address button it hangs from */
  anchorRef: RefObject<HTMLElement | null>;
};

/** the connected account: address, copy, Etherscan, disconnect */
export const WalletInfo = ({ open, onClose, anchorRef }: WalletInfoProps) => {
  const { address = '', walletChainId } = useDappStatus();
  const { disconnect } = useDisconnect();

  const handleDisconnect = () => {
    disconnect?.();
    trackMatomoEvent(MATOMO_CLICK_EVENTS_TYPES.disconnectWalletManually);
    onClose();
  };

  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorRef={anchorRef}
      placement="bottom"
      align="end"
      // 8px below the header: the button sits 14px above its bottom edge
      offset={22}
      width={320}
      aria-label="Account"
      style={CARD_STYLE}
    >
      <Stack direction="row" justify="end">
        <IconButton
          variant="ghost"
          icon={<IconCross />}
          aria-label="Close"
          onClick={onClose}
        />
      </Stack>
      <Stack gap={32} align="center">
        <Stack gap={16} align="center">
          <Identicon address={address} size={64} />
          <Stack direction="row" align="center" gap={8}>
            <H3 as="span" data-testid="connectedAddress">
              <Hex value={address} />
            </H3>
            <Copy text={address} data-testid="copyAddressBtn" />
            <TextLink
              variant="secondary"
              href={getEtherscanAddressLink(
                walletChainId ?? config.defaultChain,
                address,
              )}
              aria-label="View on Etherscan"
              dataTestId={{ root: 'etherscanBtn' }}
            >
              <IconEtherscan width={20} height={20} display="block" />
            </TextLink>
          </Stack>
        </Stack>
        {disconnect && (
          <Button
            variant="outline"
            fullWidth
            onClick={handleDisconnect}
            dataTestId={{ root: 'disconnectBtn' }}
          >
            Disconnect wallet
          </Button>
        )}
      </Stack>
    </Popover>
  );
};
