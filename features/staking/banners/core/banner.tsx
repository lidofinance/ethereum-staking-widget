import { Collapse } from 'shared/motion';

import { useBannerEnabled, type StakeBannerKey } from './use-banner-enabled';

import type { ComponentType, ReactElement, ReactNode } from 'react';

/** the banner cannot tell yet: it holds its slot empty, nothing below shows */
export const BANNER_PENDING = 'pending';

/**
 * A banner's call on one render: its view's props to show, `null` to stay
 * out (a router's next banner gets the slot), or BANNER_PENDING
 */
export type BannerDecision<TView> = TView | null | typeof BANNER_PENDING;

type BannerDefinition<TProps, TView> = {
  /** its `products.stake.banners` switch; `null`: none */
  manifestSwitch: StakeBannerKey | null;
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
  {
    manifestSwitch,
    useDecision,
    View,
    animate = false,
  }: BannerDefinition<TProps, TView>,
): Banner<TProps> => {
  type DecidedProps = {
    props: TProps;
    fallback: ReactNode;
  };

  const Decided = ({ props, fallback }: DecidedProps) => {
    const decision = useDecision(props);
    const isShown = decision !== null && decision !== BANNER_PENDING;
    const view = isShown ? <View {...decision} /> : null;
    const next = decision === null ? fallback : null;
    if (!animate) return <>{view ?? next}</>;
    return (
      <>
        <Collapse open={isShown}>{view}</Collapse>
        {next}
      </>
    );
  };
  Decided.displayName = `${name}Decision`;

  // switched off, the decision does not mount: nothing it reads loads
  const DefinedBanner = ({
    fallback = null,
    ...props
  }: TProps & FallbackProps) =>
    useBannerEnabled(manifestSwitch) ? (
      <Decided props={props as TProps} fallback={fallback} />
    ) : (
      <>{fallback}</>
    );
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
