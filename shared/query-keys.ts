import {
  defineQueryKeys,
  keyByAccount,
  keyByChain,
  keyWithoutArgs,
} from 'modules/query';

export const sharedKeys = defineQueryKeys('shared', {
  addressValidation: {
    /** the api pod's verdict on one account */
    api: keyByAccount(),
    /** the web pod's blocklist, the fallback when the api is down */
    staticFile: keyWithoutArgs(),
  },
  geoAvailability: keyWithoutArgs(),
  wstethStethRate: keyByChain(),
  lido: {
    smaApr: keyWithoutArgs(),
    stats: keyWithoutArgs(),
  },
});
