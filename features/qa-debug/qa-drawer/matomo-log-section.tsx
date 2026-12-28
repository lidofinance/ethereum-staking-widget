import { FC, useState, useSyncExternalStore } from 'react';
import {
  Accordion,
  Button,
  Checkbox,
  Description,
  Stack,
  Typography,
} from '@lidofinance/lido-app-ui';

import { QA_KEYS } from 'consts/qa-keys';

import {
  clearMatomoEventLog,
  getMatomoEventLog,
  getMatomoEventLogServerSnapshot,
  subscribeToMatomoEventLog,
} from '../matomo-log';
import { LogList } from './styles';

const formatTime = (time: number): string => {
  const date = new Date(time);
  return `${date.toTimeString().slice(0, 8)}.${String(
    date.getMilliseconds(),
  ).padStart(3, '0')}`;
};

// Applied live — trackMatomoEvent reads the flag on every call, no reload.
const LoggingToggle: FC = () => {
  const [enabled, setEnabled] = useState(
    () => localStorage.getItem(QA_KEYS.matomoLogging) === 'true',
  );

  const toggle = (next: boolean) => {
    setEnabled(next);
    if (next) localStorage.setItem(QA_KEYS.matomoLogging, 'true');
    else localStorage.removeItem(QA_KEYS.matomoLogging);
  };

  return (
    <Checkbox
      label="Log Matomo events (console + list below)"
      checked={enabled}
      onChange={(event) => toggle(event.currentTarget.checked)}
    />
  );
};

export const MatomoLogSection: FC = () => {
  const entries = useSyncExternalStore(
    subscribeToMatomoEventLog,
    getMatomoEventLog,
    getMatomoEventLogServerSnapshot,
  );

  return (
    <Accordion title={`Matomo event log (${entries.length})`}>
      <Stack gap={12}>
        <LoggingToggle />
        <Description color="secondary">
          Events sent via trackMatomoEvent while logging is on, newest first.
          The last 200 are kept.
        </Description>
        <Stack direction="row" gap={8}>
          <Button
            size="small"
            variant="outline"
            onClick={clearMatomoEventLog}
            disabled={entries.length === 0}
          >
            Clear log
          </Button>
        </Stack>
        {entries.length > 0 && (
          <LogList data-testid="matomo-event-log">
            {entries.map(({ id, time, label, event }) => (
              <li key={id}>
                <Typography variant="inherit" as="span" color="secondary">
                  {formatTime(time)}
                </Typography>{' '}
                <Typography variant="inherit" as="span" weight="bold">
                  {label}
                </Typography>
                {` — ${event.join(' · ')}`}
              </li>
            ))}
          </LogList>
        )}
      </Stack>
    </Accordion>
  );
};
