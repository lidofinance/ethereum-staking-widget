import {
  MATOMO_CATEGORY,
  MATOMO_CLICK_EVENTS,
  MATOMO_CLICK_EVENTS_TYPES,
  MATOMO_EVENT_MAPS,
  MATOMO_EVENTS,
} from '..';

describe('matomo events', () => {
  it('repeats no key across maps', () => {
    const keys = MATOMO_EVENT_MAPS.flatMap((events) => Object.keys(events));
    expect(new Set(keys).size).toBe(keys.length);
    expect(Object.keys(MATOMO_EVENTS)).toHaveLength(keys.length);
  });

  it('keys a map by its own keys', () => {
    expect(MATOMO_CLICK_EVENTS_TYPES.connectWallet).toBe('connectWallet');
    expect(Object.keys(MATOMO_CLICK_EVENTS_TYPES)).toEqual(
      Object.keys(MATOMO_CLICK_EVENTS),
    );
  });

  it('files every event under a known category', () => {
    const categories = new Set<string>(Object.values(MATOMO_CATEGORY));
    for (const [category, action, name] of Object.values(MATOMO_EVENTS)) {
      expect(categories.has(category)).toBe(true);
      expect(action).not.toBe('');
      expect(name).not.toBe('');
    }
  });
});
