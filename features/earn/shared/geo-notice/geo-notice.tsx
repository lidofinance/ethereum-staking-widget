import { MessageBox, Spinner, Stack } from '@lidofinance/lido-app-ui';

import { GEO_NOTICE_TEXTS } from './consts';
import { useGeoNoticeState } from './use-geo-notice-state';

import type { ReactNode } from 'react';

type GeoNoticeProps = {
  showLimitedNotice?: boolean;
  // replaces the default text in the "limited" state
  limitedText?: ReactNode;
  // rendered while there is nothing to notify about
  fallback?: ReactNode;
  className?: string;
};

export const GeoNotice = ({
  showLimitedNotice = true,
  limitedText,
  fallback = null,
  className,
}: GeoNoticeProps) => {
  const state = useGeoNoticeState(showLimitedNotice);

  if (!state) return <>{fallback}</>;

  const isChecking = state === 'checking' || state === 'checking-slow';
  const text =
    state === 'limited' && limitedText ? limitedText : GEO_NOTICE_TEXTS[state];

  return (
    <MessageBox
      className={className}
      icon={!isChecking}
      dataTestId={{ root: 'geo-notice' }}
      data-geo-notice-state={state}
    >
      {isChecking ? (
        // until MessageBox takes a custom icon (upstream request)
        <Stack direction="row" gap={12}>
          <Spinner size="md" decorative />
          {text}
        </Stack>
      ) : (
        text
      )}
    </MessageBox>
  );
};
