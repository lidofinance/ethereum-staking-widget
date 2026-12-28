import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import styled, { keyframes } from 'styled-components';
import {
  AddressButton,
  Button,
  IconButton,
  IconDay,
  IconGear,
  IconNight,
  ThemeName,
  useThemeToggle,
} from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { SETTINGS_PATH } from 'consts/urls';
import { useDappStatus } from 'modules/web3';
import { ConnectButton, WalletInfo } from 'shared/wallet';

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
`;

// one width for every wallet state, so the header does not shift:
// fits "Connect wallet" and any trimmed address
const WALLET_BUTTON_WIDTH = 148;

// fades in once, when the wallet state is known
const FadeIn = styled.span`
  display: inline-flex;

  @media (prefers-reduced-motion: no-preference) {
    animation: ${fadeIn} var(--lido-app-ui-duration-fast)
      var(--lido-app-ui-easing-out);
  }
`;

// lido-app-ui's ThemeSwitcher is a surface button; the design's is ghost
const ThemeButton = () => {
  const { themeName, toggleTheme } = useThemeToggle();
  return (
    <IconButton
      variant="ghost"
      icon={themeName === ThemeName.dark ? <IconDay /> : <IconNight />}
      aria-label="Switch theme"
      onClick={toggleTheme}
      dataTestId={{ root: 'themeToggler' }}
    />
  );
};

const ResolvedWalletButton = () => {
  const { address } = useDappStatus();
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const addressButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <FadeIn>
      {address ? (
        <>
          <AddressButton
            ref={addressButtonRef}
            address={address}
            onClick={() => setIsInfoOpen((open) => !open)}
            style={{ width: WALLET_BUTTON_WIDTH, justifyContent: 'center' }}
            data-testid="accountSectionHeader"
          />
          <WalletInfo
            open={isInfoOpen}
            onClose={() => setIsInfoOpen(false)}
            anchorRef={addressButtonRef}
          />
        </>
      ) : (
        <ConnectButton
          size="small"
          fullWidth={false}
          style={{ width: WALLET_BUTTON_WIDTH }}
          dataTestId={{ root: 'connectBtn' }}
        />
      )}
    </FadeIn>
  );
};

// the server and the first client render both hold the placeholder:
// the wallet is known only after the boot reconnect settles
const WalletButton = () => {
  const { isWalletResolving } = useDappStatus();
  if (isWalletResolving) {
    return (
      // the address button's pill, empty
      <Button
        size="small"
        variant="outline"
        disabled
        style={{
          width: WALLET_BUTTON_WIDTH,
          background: 'var(--lido-app-ui-color-background-surface)',
        }}
      >
        {/* read by screen readers; invisible, but it gives the button its height */}
        <span style={{ opacity: 0 }}>Loading wallet</span>
      </Button>
    );
  }
  return <ResolvedWalletButton />;
};

export const HeaderActions = () => {
  const [searchParams] = useSearchParams();
  return (
    <>
      {config.ipfsMode && (
        <IconButton
          variant="ghost"
          href={SETTINGS_PATH}
          icon={<IconGear />}
          aria-label="Settings"
        />
      )}
      {/* an embedding app fixes the theme */}
      {!searchParams.get('theme') && <ThemeButton />}
      <WalletButton />
    </>
  );
};
