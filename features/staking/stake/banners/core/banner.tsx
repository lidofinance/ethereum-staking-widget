import type { ComponentType, ReactElement, ReactNode } from 'react';

import { Collapse } from '../../../utils';

/** the banner cannot tell yet: it holds its slot empty, nothing below shows */
export const BANNER_PENDING = 'pending';

/**
 * A banner's call on one render: its view's props to show, `null` to stay
 * out (a router's next banner gets the slot), or BANNER_PENDING
 */
export type BannerDecision<TView> = TView | null | typeof BANNER_PENDING;

type BannerDefinition<TProps, TView> = {
  /** a hook: reads everything the banner depends on and decides */
  useDecision: (props: TProps) => BannerDecision<TView>;
  View: ComponentType<TView>;
  /** slides in, moving what is under it, instead of popping in */
  animate?: boolean;
};

type FallbackProps = {
  /** shown when the banner stays out; a router passes its next banner */
  fallback?: ReactNode;
};

/** mounted where it goes, the banner decides itself whether it shows */
export type Banner<TProps extends object = object> = {
  (props: TProps & FallbackProps): ReactElement | null;
  displayName?: string;
};

export const defineBanner = <TProps extends object, TView extends object>(
  name: string,
  { useDecision, View, animate = false }: BannerDefinition<TProps, TView>,
): Banner<TProps> => {
  const DefinedBanner = ({
    fallback = null,
    ...props
  }: TProps & FallbackProps) => {
    const decision = useDecision(props as TProps);
    const isShown = decision !== null && decision !== BANNER_PENDING;
    const view = isShown ? <View {...decision} /> : null;
    const rest = decision === null ? fallback : null;
    if (!animate) return <>{view ?? rest}</>;
    return (
      <>
        <Collapse open={isShown}>{view}</Collapse>
        {rest}
      </>
    );
  };
  DefinedBanner.displayName = name;
  return DefinedBanner;
};

/**
 * One slot for several banners: the first that shows takes it, in the
 * given order. A lower one mounts, and reads, only once the ones above stay out
 */
export const defineBannerRouter = <TProps extends object>(
  name: string,
  banners: readonly Banner<TProps>[],
) => {
  const BannerRouter = (props: TProps) => (
    <>
      {banners.reduceRight<ReactNode>(
        (fallback, NextBanner) => (
          <NextBanner {...props} fallback={fallback} />
        ),
        null,
      )}
    </>
  );
  BannerRouter.displayName = name;
  return BannerRouter;
};
