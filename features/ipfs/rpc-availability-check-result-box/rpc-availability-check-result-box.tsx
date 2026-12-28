import { Button, MessageBox, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { SETTINGS_PATH } from 'consts/urls';
import { useIPFSInfoBoxStatuses } from 'providers/ipfs-info-box-statuses';
import { useLocalNavigate } from 'shared/components/local-link';

export const IPFS_INFO_URL = `${config.docsOrigin}/ipfs/about`;

export const RPCAvailabilityCheckResultBox = () => {
  const { isRPCAvailable, handleClickDismiss } = useIPFSInfoBoxStatuses();
  const navigate = useLocalNavigate();

  const openSettings = () => {
    void navigate(SETTINGS_PATH);
    handleClickDismiss();
  };

  return (
    <MessageBox
      variant={isRPCAvailable ? 'success' : 'error'}
      headline={
        isRPCAvailable
          ? 'The pre-installed RPC node URL is now functioning correctly.'
          : 'The pre-installed RPC node URL is not now functioning.'
      }
      actionPlacement="bottom"
      action={
        isRPCAvailable ? (
          <Button size="small" variant="outline" onClick={handleClickDismiss}>
            Dismiss
          </Button>
        ) : (
          <Button size="small" onClick={openSettings}>
            Open settings page
          </Button>
        )
      }
    >
      <Stack gap={8}>
        <div>
          You are currently using the IPFS widget version.{' '}
          <TextLink size="inherit" href={IPFS_INFO_URL}>
            What is IPFS
          </TextLink>
        </div>
        <div>
          {isRPCAvailable
            ? 'However, you can visit the settings if you wish to customize your own RPC node URL.'
            : 'You should visit the settings page and specify your own RPC node URL.'}
        </div>
      </Stack>
    </MessageBox>
  );
};
