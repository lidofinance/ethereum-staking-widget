import { Button, type ButtonAsButtonProps } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { getPrettyChainName, useDappStatus } from 'modules/web3';
import { motionFade, toMotionState } from 'shared/motion';

import { useConnectWallet } from '../connect/use-connect-wallet';

// always a button: it connects, switches the chain, or submits
type ConnectButtonProps = ButtonAsButtonProps & {
  /** the chain the action sends on, when not the dapp chain: asked for until the wallet is there */
  chainId?: number;
};

// lets a long label shrink to the button and truncate
const StyledButton = styled(Button)`
  > span {
    min-width: 0;
    max-width: 100%;
  }
`;

const FadeInText = styled.span`
  min-width: 0;
  max-width: 100%;
  ${motionFade()}
`;

export const ConnectButton = ({
  children,
  loading,
  disableOnLoading,
  onClick,
  disabled,
  type,
  chainId: targetChainId,
  ...props
}: ConnectButtonProps) => {
  const {
    isWalletResolving,
    isChainMatched,
    isConnecting,
    isWalletConnected,
    isSwitchChainPending,
    chainId,
    walletChainId,
    canSwitchChain,
    requestChangeChain,
  } = useDappStatus();
  const { handleConnect } = useConnectWallet();

  const showContent = !isWalletResolving;
  let buttonContent = children;
  let buttonLoading = loading ?? false;
  let buttonDisableOnLoading = disableOnLoading;
  let buttonOnClick = onClick;
  let buttonDisabled = disabled ?? false;
  let buttonType = type;

  if (!isWalletConnected) {
    buttonContent = 'Connect wallet';
    buttonLoading = showContent && isConnecting;
    buttonDisableOnLoading = true;
    buttonOnClick = isConnecting ? undefined : () => handleConnect();
    // connecting is not submitting, even inside a form: what disables the
    // submit (e.g. an invalid form) does not disable connecting
    buttonDisabled = false;
    buttonType = 'button';
  }

  const requiredChainId = targetChainId ?? chainId;
  const isOnRequiredChain = targetChainId
    ? walletChainId === targetChainId
    : isChainMatched;

  if (isWalletConnected && !isOnRequiredChain) {
    buttonContent = `Switch to ${getPrettyChainName(requiredChainId)}`;
    buttonLoading = isSwitchChainPending;
    buttonDisableOnLoading = true;
    buttonDisabled = !canSwitchChain;
    // The switch can end within the click: the button is a submit by then, and
    // the click must not go on to submit the form
    buttonOnClick = isSwitchChainPending
      ? undefined
      : (event) => {
          event.preventDefault();
          void requestChangeChain(requiredChainId);
        };
    buttonType = 'button';
  }

  return (
    <StyledButton
      fullWidth
      loading={buttonLoading}
      disableOnLoading={buttonDisableOnLoading}
      onClick={buttonOnClick}
      disabled={buttonDisabled}
      type={buttonType}
      {...props}
    >
      <FadeInText data-state={toMotionState(showContent)}>
        {buttonContent}
      </FadeInText>
    </StyledButton>
  );
};
