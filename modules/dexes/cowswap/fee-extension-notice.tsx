import { ButtonIcon, Copy } from '@lidofinance/lido-ui';
import styled, { css } from 'styled-components';

import { WarningIcon } from 'shared/banners/info-banner/styles';
import { useCopyToClipboard } from 'shared/hooks';

export const FEE_EXTENSION_DETECTED_TEXT =
  'We detected a browser extension that can change your order before it reaches your wallet, for example by adding extra fees. To swap safely, disable extensions that interact with your wallet and reload the page.';
export const CHECK_APP_DATA_TEXT =
  'Before you confirm, check that App Data in your wallet matches:';
export const CHECK_APP_DATA_AFTER_DETECTION_TEXT =
  'Or check that App Data in your wallet confirmation matches:';

const NoticeWrapper = styled.div<{ $maxWidth?: number }>`
  position: relative;
  margin: 0 auto ${({ theme }) => theme.spaceMap.md}px;
  width: 100%;
  max-width: ${({ $maxWidth }) => ($maxWidth ? `${$maxWidth}px` : 'none')};

  p + p {
    margin-top: ${({ theme }) => theme.spaceMap.sm}px;
  }
`;

// a card in the widget's own shape and shadow; the warning one keeps the warning banner colors
const NoticeCard = styled.div<{ $isWarning?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spaceMap.md}px;
  padding: ${({ theme }) => theme.spaceMap.lg}px;
  border-radius: ${({ theme }) => theme.borderRadiusesMap.xl}px;
  box-shadow: 0 2px 12px var(--lido-color-shadowLight);

  font-size: 14px;
  line-height: 20px;
  background-color: var(--lido-color-foreground);
  color: var(--lido-color-text);

  ${({ $isWarning }) =>
    $isWarning &&
    css`
      font-size: 12px;
      font-weight: 700;
      background-color: #fdf3e5;
      color: var(--lido-color-warning);
    `}
`;

const NoticeBody = styled.div`
  flex: 1 1 auto;
  min-width: 0;
`;

const HashBox = styled.div`
  margin-top: ${({ theme }) => theme.spaceMap.sm}px;
  padding: ${({ theme }) => theme.spaceMap.sm}px
    ${({ theme }) => theme.spaceMap.md}px;
  border-radius: ${({ theme }) => theme.borderRadiusesMap.md}px;
  background-color: var(--lido-color-backgroundSecondary);
`;

const CopyRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spaceMap.sm}px;

  font-family: monospace;
  font-size: 13px;
  font-weight: 400;
  word-break: break-all;
  color: var(--lido-color-text);
`;

const CopyValue = ({ value }: { value: string }) => {
  const handleCopy = useCopyToClipboard(value);

  return (
    <CopyRow>
      <span data-testid="feeExtensionAppData">{value}</span>
      <ButtonIcon
        color="primary"
        icon={<Copy />}
        size="xs"
        variant="translucent"
        onClick={handleCopy}
        data-testid="feeExtensionAppDataCopy"
      />
    </CopyRow>
  );
};

type FeeExtensionNoticeProps = {
  isDetected: boolean;
  // app data of a native ETH sale the wallet is confirming
  appData: string | null;
  maxWidth?: number;
};

export const FeeExtensionNotice = ({
  isDetected,
  appData,
  maxWidth,
}: FeeExtensionNoticeProps) => {
  if (!isDetected && !appData) return null;

  return (
    <NoticeWrapper $maxWidth={maxWidth} data-testid="feeExtensionNotice">
      <NoticeCard $isWarning={isDetected}>
        {isDetected && <WarningIcon />}
        <NoticeBody>
          {isDetected && <p>{FEE_EXTENSION_DETECTED_TEXT}</p>}
          {appData && (
            <>
              <p>
                {isDetected
                  ? CHECK_APP_DATA_AFTER_DETECTION_TEXT
                  : CHECK_APP_DATA_TEXT}
              </p>
              <HashBox>
                <CopyValue value={appData} />
              </HashBox>
            </>
          )}
        </NoticeBody>
      </NoticeCard>
    </NoticeWrapper>
  );
};
