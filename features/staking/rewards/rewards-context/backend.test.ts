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

  it('uses the api route outside IPFS, even with a public backend set', () => {
    config.rewardsBackendBasePath = BACKEND;
    expect(getRewardsHistoryBase()).toBe('/api/rewards');
  });

  it('calls the backend directly in IPFS mode', () => {
    Object.assign(config, { ipfsMode: true, rewardsBackendBasePath: BACKEND });
    expect(getRewardsHistoryBase()).toBe(BACKEND);
  });

  it('is null in IPFS mode without a backend', () => {
    config.ipfsMode = true;
    expect(getRewardsHistoryBase()).toBeNull();
  });
});
