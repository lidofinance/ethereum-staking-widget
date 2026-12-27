import { getClientKey, getNetworkKey } from '../client-key.js';

const IP = '203.0.113.7';

describe('getClientKey', () => {
  it('keeps an IPv4 address as is', () => {
    expect(getClientKey(IP)).toBe(IP);
  });

  it.each([
    ['2001:db8:1:2:aaaa:bbbb:cccc:dddd', '2001:db8:1:2::/64'],
    ['2001:db8:1:2::1', '2001:db8:1:2::/64'],
    ['2001:0db8:0001:0002::1', '2001:db8:1:2::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
    ['2001:DB8:1:2::1', '2001:db8:1:2::/64'],
    ['64:ff9b::192.0.2.1', '64:ff9b:0:0::/64'],
  ])('cuts %s to its /64', (ip, key) => {
    expect(getClientKey(ip)).toBe(key);
  });
});

describe('getNetworkKey', () => {
  it('cuts an IPv6 address to its /48', () => {
    expect(getNetworkKey('2001:db8:1:2::1')).toBe('2001:db8:1::/48');
    expect(getNetworkKey('2001:db8:1:ffff::1')).toBe('2001:db8:1::/48');
  });

  it('has no wider key for IPv4', () => {
    expect(getNetworkKey(IP)).toBeNull();
  });
});
