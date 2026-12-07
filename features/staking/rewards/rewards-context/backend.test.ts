import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getRewardsHistoryBase } from './backend';

const config = vi.hoisted(() => ({
  ipfsMode: false,
  rewardsApiEnabled: false,
  rewardsBackendBasePath: undefined as string | undefined,
}));

vi.mock('config', () => ({ config }));

const BACKEND = 'https://rewards.example';

describe('getRewardsHistoryBase', () => {
  beforeEach(() => {
    Object.assign(config, {
      ipfsMode: false,
      rewardsApiEnabled: false,
      rewardsBackendBasePath: undefined,
    });
  });

  it('uses the API route proxy when the server has the backend', () => {
    Object.assign(config, {
      rewardsApiEnabled: true,
      rewardsBackendBasePath: BACKEND,
    });
    expect(getRewardsHistoryBase()).toBe('/api/rewards');
  });

  it('calls the backend directly without the proxy', () => {
    config.rewardsBackendBasePath = BACKEND;
    expect(getRewardsHistoryBase()).toBe(BACKEND);
  });

  it('calls the backend directly in IPFS mode, proxy or not', () => {
    Object.assign(config, {
      ipfsMode: true,
      rewardsApiEnabled: true,
      rewardsBackendBasePath: BACKEND,
    });
    expect(getRewardsHistoryBase()).toBe(BACKEND);
  });

  it('is null when neither is configured', () => {
    expect(getRewardsHistoryBase()).toBeNull();
    config.ipfsMode = true;
    expect(getRewardsHistoryBase()).toBeNull();
  });
});
