import { createRouteRegistry } from '../../utils';

import { l1UnwrapRoute } from './routes/l1/unwrap';
import { l1WrapEthRoute } from './routes/l1/wrap-eth';
import { l1WrapStethRoute } from './routes/l1/wrap-steth';
import { l2UnwrapRoute } from './routes/l2/unwrap';
import { l2WrapRoute } from './routes/l2/wrap';
import type { WrapRouteSpec } from './types';

// A new route is a folder in routes/l1 or routes/l2 implementing WrapRoute,
// listed here. First match wins
const registry = createRouteRegistry<WrapRouteSpec>([
  l1WrapStethRoute,
  l1WrapEthRoute,
  l1UnwrapRoute,
  l2WrapRoute,
  l2UnwrapRoute,
]);

/** the route that converts `tokenIn`; null when none can */
export const resolveWrapRoute = registry.resolve;
export const isWrapRoutable = registry.isRoutable;
