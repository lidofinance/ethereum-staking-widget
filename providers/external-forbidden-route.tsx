import { useCallback, useMemo, ReactNode } from 'react';
import { createSearchParams, useNavigate, useSearchParams } from 'react-router';

import { useRouterPath } from 'shared/hooks/use-router-path';
import { useConfig } from 'config';
import { isRouteDisabled } from 'config/external-config';
import { getHomePath, withProductQuery } from 'config/external-config/products';
import {
  useProductQuery,
  useProductsUrlState,
} from 'config/external-config/use-products-url-state';
import { toSearchParamsInit } from 'utils/to-search-params-init';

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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { externalConfig } = useConfig();
  const productsUrlState = useProductsUrlState();
  const productQuery = useProductQuery();

  const checkPathEffect = useCallback(() => {
    if (!isDisabled) return;
    // search params exclude route params, so they cannot leak into the redirect
    const query = withProductQuery(
      Object.fromEntries(searchParams),
      productQuery,
    );
    // `/` when stake is enabled, else the first enabled product
    void navigate({
      pathname: getHomePath(productsUrlState, externalConfig),
      search: createSearchParams(toSearchParamsInit(query)).toString(),
    });
  }, [
    isDisabled,
    navigate,
    searchParams,
    productsUrlState,
    productQuery,
    externalConfig,
  ]);

  const effectDeps = useMemo(() => [isDisabled], [isDisabled]);

  return (
    <>
      <LayoutEffectSsrDelayed effect={checkPathEffect} deps={effectDeps} />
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
