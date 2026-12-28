import { config } from 'config';

import { resolveLendDeployment, resolveLendIndexerUrl } from './deployments';

/** the Lend deployment of the app's default chain */
export const getActiveLendDeployment = () =>
  resolveLendDeployment(config.defaultChain, config.lendDeployment);

/** the indexer of the active deployment; LEND_INDEXER_URL names another host */
export const getActiveLendIndexerUrl = () =>
  resolveLendIndexerUrl(getActiveLendDeployment(), config.lendIndexerUrl);
