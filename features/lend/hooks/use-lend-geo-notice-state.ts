import { useGeoAvailability } from 'shared/hooks/use-geo-availability';
import { useIsDelayExceeded } from 'shared/hooks/use-is-delay-exceeded';
import { getGeoNoticeState, type GeoNoticeState } from 'utils/geo';

const GEO_SLOW_CHECK_DELAY_MS = 5000;

/** the notice of a market that needs the region check; none when it is open */
export const useLendGeoNoticeState = (): GeoNoticeState | null => {
  const { isResolving, isLimited, country } = useGeoAvailability();
  const isSlow = useIsDelayExceeded(isResolving, GEO_SLOW_CHECK_DELAY_MS);

  return getGeoNoticeState({
    isChecking: isResolving,
    isSlow,
    isLimited,
    isUnresolved: !isResolving && country === null,
    showLimitedNotice: true,
  });
};
