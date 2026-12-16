import {
  defineQueryKeys,
  keyBy,
  keyByChain,
  keyWithoutArgs,
} from 'modules/query';

import type { Address } from 'viem';

type RpcCheckArgs = {
  rpcUrl: string;
  stethAddress: Address | null | undefined;
};

/** the manifest fields the remote version is resolved from */
type RemoteVersionArgs = {
  ens?: string;
  cid?: string;
  leastSafeVersion?: string;
};

export const ipfsKeys = defineQueryKeys('ipfs', {
  rpcAvailability: keyByChain<RpcCheckArgs>(),
  securityStatus: {
    /** the CID this bundle was loaded from */
    currentCid: keyWithoutArgs(),
    remoteVersion: keyBy<RemoteVersionArgs>(),
  },
});
