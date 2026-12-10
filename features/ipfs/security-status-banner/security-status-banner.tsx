import { Button, Modal, Stack, TxStatus } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { X_URL } from 'consts/external-links';
import { useAddressValidation } from 'providers/address-validation-provider';
import NoSsrWrapper from 'shared/components/no-ssr-wrapper';

import { useVersionStatus } from './use-version-status';

import type { MouseEvent } from 'react';

type WarningContentOptions = {
  isUpdateAvailable: boolean;
  isVersionUnsafe: boolean;
  isNotVerifiable: boolean;
  isIpfs: boolean;
  isNotValidAddress: boolean;
};

type WarningContent = {
  title: string | null;
  message?: string;
  canClose?: boolean;
  showTwitterLink?: boolean;
};

const warningContent = ({
  isUpdateAvailable,
  isVersionUnsafe,
  isNotVerifiable,
  isIpfs,
  isNotValidAddress,
}: WarningContentOptions): WarningContent => {
  switch (true) {
    // not veryfiable, only for IPFS
    case isIpfs && isNotVerifiable:
      return {
        title: 'This IPFS version can’t be verified',
        message: 'Please try again later',
        canClose: false,
      };
    //  IPFS ver is less than leastSafeVersion, but new version is available
    case isIpfs && isVersionUnsafe && isUpdateAvailable:
      return {
        title: 'This IPFS version has issues that could impact your experience',
        canClose: false,
      };
    // we can show this banner on both infra and IPFS
    case isVersionUnsafe && !isUpdateAvailable:
      return {
        title:
          'The Lido staking widget is currently down. A fix is in progress',
        canClose: false,
        showTwitterLink: true,
      };
    case isVersionUnsafe && isUpdateAvailable:
      return {
        title:
          'This version of Lido staking widget has issues that could impact your experience.',
        canClose: false,
        showTwitterLink: false,
      };
    // outdated IPFS
    case isIpfs && isUpdateAvailable:
      return {
        title: 'This is not the most up to date version of the IPFS widget',
        message:
          'Please note that the functionality of this version may be lacking',
        canClose: true,
      };
    case isNotValidAddress:
      return {
        title: 'Sorry, access is currently unavailable.',
        canClose: false,
      };
    default:
      return { title: null };
  }
};

export const SecurityStatusBanner = () => {
  const {
    areConditionsAccepted,
    setConditionsAccepted,
    isUpdateAvailable,
    isVersionUnsafe,
    isNotVerifiable,
    data,
  } = useVersionStatus();
  const { isValidAddress, setIsValidAddress } = useAddressValidation();
  const { title, message, canClose, showTwitterLink } = warningContent({
    isUpdateAvailable,
    isVersionUnsafe,
    isNotVerifiable,
    isIpfs: config.ipfsMode,
    isNotValidAddress: !isValidAddress,
  });

  const showModal =
    (!!title && !(canClose && areConditionsAccepted)) || !isValidAddress;

  return (
    <NoSsrWrapper>
      <Modal
        open={showModal}
        withOverlay
        // only the invalid address warning can be closed this way
        dismissible={!isValidAddress}
        onClose={!isValidAddress ? () => setIsValidAddress(true) : undefined}
        aria-label="Security warning"
      >
        <TxStatus
          status="warning"
          title={title}
          message={message}
          footer={
            <Stack gap={12}>
              {showTwitterLink && (
                <Button fullWidth href={X_URL} target="_self">
                  Check X for more info
                </Button>
              )}
              {/* We don't want to show this button if the address is not valid */}
              {isUpdateAvailable && isValidAddress && (
                <Button
                  fullWidth
                  href={data.remoteCidLink ?? window.location.href}
                  target="_self"
                  onClick={
                    config.ipfsMode
                      ? undefined
                      : (e: MouseEvent) => {
                          e.preventDefault();
                          window.location.reload();
                        }
                  }
                >
                  Click to update to the newest version
                </Button>
              )}
              {canClose && (
                <Button
                  fullWidth
                  variant="outline"
                  onClick={() => setConditionsAccepted(true)}
                >
                  Accept the possible issues and proceed
                </Button>
              )}
            </Stack>
          }
        />
      </Modal>
    </NoSsrWrapper>
  );
};
