import { defineQueryKeys, keyBy } from 'modules/query';

import type { ManifestKey } from './external-config/validate';

type ExternalManifestArgs = {
  manifestKey: ManifestKey;
  manifestUrl: string;
};

export const configKeys = defineQueryKeys('config', {
  /** the remote config manifest entry the app runs with */
  externalManifest: keyBy<ExternalManifestArgs>(),
});
