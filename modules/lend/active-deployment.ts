import { config } from 'config';

import { resolveLendDeployment } from './deployments';

/** the Lend deployment of the app's default chain */
export const getActiveLendDeployment = () =>
  resolveLendDeployment(config.defaultChain, config.lendDeployment);
