import { Body, Spinner, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { RegionIcon, RegionWarningIcon } from 'assets/lend';

import { LEND_TERMS_URL } from '../consts';
import { useLendGeoNoticeState } from '../hooks/use-lend-geo-notice-state';

import styles from './lend-geo-notice.module.css';

import type { ReactNode } from 'react';
import type { GeoNoticeState } from 'utils/geo';

const termsNote = (
  <>
    See the{' '}
    <TextLink size="inherit" href={LEND_TERMS_URL}>
      Terms of Use
    </TextLink>{' '}
    for more information.
  </>
);

const LEND_GEO_NOTICE_TEXTS: Record<GeoNoticeState, ReactNode> = {
  checking:
    'Checking availability in your region. This usually takes a moment.',
  'checking-slow': 'Still checking. This is taking longer than usual.',
  limited: <>This market isn’t available in your region. {termsNote}</>,
  unresolved: (
    <>
      We couldn’t verify your region, so this market is unavailable for now.{' '}
      {termsNote}
    </>
  ),
};

type LendGeoNoticeProps = {
  // shown when the region check lets the market open
  children?: ReactNode;
};

/** the region notice of a market that needs the check, else its children */
export const LendGeoNotice = ({ children = null }: LendGeoNoticeProps) => {
  const state = useLendGeoNoticeState();

  if (!state) return <>{children}</>;

  const isChecking = state === 'checking' || state === 'checking-slow';

  return (
    <Stack
      direction="row"
      align="center"
      gap={12}
      role="status"
      data-testid="lend-geo-notice"
      data-geo-notice-state={state}
    >
      {isChecking ? (
        <Spinner size="md" decorative />
      ) : (
        <span className={styles.icon} aria-hidden="true">
          <RegionIcon />
          <RegionWarningIcon className={styles.warningIcon} />
        </span>
      )}
      <Body as="span">{LEND_GEO_NOTICE_TEXTS[state]}</Body>
    </Stack>
  );
};
