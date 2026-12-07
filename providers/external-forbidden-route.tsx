import { useCallback, useMemo, ReactNode } from 'react';
import { useRouter } from 'next/router';

import { useRouterPath } from 'shared/hooks/use-router-path';
import { useConfig } from 'config';
import { isRouteDisabled } from 'config/external-config';
import { getHomePath, getRedirectQuery } from 'config/external-config/products';
import {
  useProductQuery,
  useProductsUrlState,
} from 'config/external-config/use-products-url-state';

import { LayoutEffectSsrDelayed } from 'shared/components/layout-effect-ssr-delayed';

type DisabledRouteGuardProps = {
  isDisabled: boolean;
  children: ReactNode;
};

/** renders nothing for a disabled route and sends the user home */
export const DisabledRouteGuard = ({
  isDisabled,
  children,
}: DisabledRouteGuardProps) => {
  const router = useRouter();
  const { externalConfig } = useConfig();
  const productsUrlState = useProductsUrlState();
  const productQuery = useProductQuery();

  const checkPathEffect = useCallback(() => {
    if (!isDisabled) return;
    const query = getRedirectQuery(router.pathname, router.query, productQuery);
    // `/` when stake is enabled, else the first enabled product
    void router.push({
      pathname: getHomePath(productsUrlState, externalConfig),
      query,
    });
  }, [isDisabled, router, productsUrlState, productQuery, externalConfig]);

  const effectDeps = useMemo(() => [isDisabled], [isDisabled]);

  return (
    <>
      <LayoutEffectSsrDelayed
        effect={checkPathEffect}
        deps={effectDeps}
        // NextJS router is not guaranteed to be isReady:true on the first render
        // and this will cause query params to be empty
        waitForNextRouter
      />
      {/* content admission follows the current route only, never the redirect outcome */}
      {!isDisabled && children}
    </>
  );
};

type ForbiddenRouteGuardProps = {
  path: string;
  children: ReactNode;
};

/** a route whose feature or page is off: remotely, by product params or at runtime */
export const ForbiddenRouteGuard = ({
  path,
  children,
}: ForbiddenRouteGuardProps) => {
  const { externalConfig } = useConfig();
  return (
    <DisabledRouteGuard isDisabled={isRouteDisabled(path, externalConfig)}>
      {children}
    </DisabledRouteGuard>
  );
};

export const ExternalForbiddenRouteProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const path = useRouterPath();
  return <ForbiddenRouteGuard path={path}>{children}</ForbiddenRouteGuard>;
};
