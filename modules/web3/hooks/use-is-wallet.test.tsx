import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router';

import { AppFlagProvider } from 'providers/app-flag';

import { useIsLedgerLive } from './use-is-wallet';

const useConnectorInfo = vi.hoisted(() => vi.fn());
vi.mock('reef-knot', () => ({ useConnectorInfo }));

const Probe = () => String(useIsLedgerLive());

it.each([
  ['/?app=ledger-live', false, true],
  ['/', true, true],
  ['/?app=other', false, false],
] as const)(
  'detects Ledger Live on first render at %s with connector status %s',
  (location, isLedgerLive, expected) => {
    useConnectorInfo.mockClear().mockReturnValue({ isLedgerLive });
    const result = renderToStaticMarkup(
      <StaticRouter location={location}>
        <AppFlagProvider>
          <Probe />
        </AppFlagProvider>
      </StaticRouter>,
    );
    expect(result).toBe(String(expected));
    expect(useConnectorInfo).toHaveBeenCalled();
  },
);
