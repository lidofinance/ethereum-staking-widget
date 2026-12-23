import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getRewardsHistoryBase } from './backend';

const config = vi.hoisted(() => ({
  ipfsMode: false,
  rewardsBackendBasePath: undefined as string | undefined,
}));

vi.mock('config', () => ({ config }));

const BACKEND = 'https://rewards.example';

describe('getRewardsHistoryBase', () => {
  beforeEach(() => {
    Object.assign(config, {
      ipfsMode: false,
      rewardsBackendBasePath: undefined,
    });
  });

  it('uses the api route when no public backend is set', () => {
    expect(getRewardsHistoryBase()).toBe('/api/rewards');
  });

  it('calls the public backend directly when its address is set', () => {
    config.rewardsBackendBasePath = BACKEND;
    expect(getRewardsHistoryBase()).toBe(`${BACKEND}/api/rewards`);
  });

  it('ignores a trailing slash of the backend address', () => {
    config.rewardsBackendBasePath = `${BACKEND}/`;
    expect(getRewardsHistoryBase()).toBe(`${BACKEND}/api/rewards`);
  });

  it('calls the backend directly in IPFS mode', () => {
    Object.assign(config, { ipfsMode: true, rewardsBackendBasePath: BACKEND });
    expect(getRewardsHistoryBase()).toBe(`${BACKEND}/api/rewards`);
  });

  it('is null in IPFS mode without a backend', () => {
    config.ipfsMode = true;
    expect(getRewardsHistoryBase()).toBeNull();
  });
});
