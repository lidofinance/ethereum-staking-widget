import type { MatomoEventType } from '@lidofinance/analytics-matomo';

/** an events map: its keys inferred, every event a [category, action, name] tuple */
export const defineMatomoEvents = <K extends string>(
  events: Record<K, MatomoEventType>,
) => events;

/**
 * An events map's keys as `{ key: 'key' }`: typed references to its events,
 * so a map is declared once
 */
export const toMatomoEventKeys = <T extends Record<string, unknown>>(
  events: T,
) =>
  Object.fromEntries(Object.keys(events).map((key) => [key, key])) as {
    readonly [K in keyof T]: K;
  };
