import { GEO_AVAILABILITY } from 'consts/geo';
import { renderHook } from 'shared/test-utils/tx-test-utils';

import { useGeoAvailability } from '../use-geo-availability';

const { useQuery } = vi.hoisted(() => ({ useQuery: vi.fn() }));

vi.mock('@tanstack/react-query', () => ({ useQuery }));
vi.mock('config', () => ({
  config: { ipfsMode: false, enableQaHelpers: false },
  useConfig: () => ({ externalConfig: { geo: { limited: [] } } }),
}));

const resolvedRegion = { country: 'GB', availability: GEO_AVAILABILITY.full };

describe('useGeoAvailability', () => {
  it.each(['fetching', 'paused'] as const)(
    'locks availability while a region recheck is %s',
    (fetchStatus) => {
      useQuery.mockReturnValue({
        data: resolvedRegion,
        fetchStatus,
        isPending: false,
        isError: false,
      });

      expect(renderHook(useGeoAvailability)).toMatchObject({
        isLimited: true,
        isResolving: true,
      });
    },
  );

  it('locks availability if a region recheck fails', () => {
    useQuery.mockReturnValue({
      data: resolvedRegion,
      fetchStatus: 'idle',
      isPending: false,
      isError: true,
    });

    expect(renderHook(useGeoAvailability)).toMatchObject({
      country: null,
      isLimited: true,
      isResolving: false,
    });
  });

  it.each([GEO_AVAILABILITY.full, GEO_AVAILABILITY.limited])(
    'applies the %s result after a region recheck succeeds',
    (availability) => {
      useQuery.mockReturnValue({
        data: { ...resolvedRegion, availability },
        fetchStatus: 'idle',
        isPending: false,
        isError: false,
      });

      expect(renderHook(useGeoAvailability)).toEqual({
        country: resolvedRegion.country,
        availability,
        isLimited: availability === GEO_AVAILABILITY.limited,
        isResolving: false,
      });
    },
  );
});
