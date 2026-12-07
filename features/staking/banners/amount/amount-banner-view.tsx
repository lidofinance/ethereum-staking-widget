import { BodyLarge, Body, Button, CloseButton } from '@lidofinance/lido-app-ui';

import GlowSrc from 'assets/banners/amount-banner-glow.svg';

import {
  trackAmountBannerCtaClick,
  type AmountBannerPlacement,
} from './matomo';
import { Actions, AmountGlow, Head, Root, Text } from './styles';
import type { AmountBannerConfig } from './types';

export type AmountBannerViewProps = {
  config: AmountBannerConfig;
  placement: AmountBannerPlacement;
  /** a dismissible banner has a close button */
  onDismiss?: () => void;
};

export const AmountBannerView = ({
  config,
  placement,
  onDismiss,
}: AmountBannerViewProps) => (
  <Root data-lido-theme="dark" data-testid="amountBanner">
    <AmountGlow src={GlowSrc} alt="" aria-hidden />
    <Head>
      <Text>
        <BodyLarge weight="semibold">{config.heading}</BodyLarge>
        <Body>{config.body}</Body>
      </Text>
      {onDismiss && <CloseButton aria-label="Dismiss" onClick={onDismiss} />}
    </Head>
    <Actions>
      {config.ctas.map((cta, index) => (
        <Button
          key={cta.href}
          href={cta.href}
          size="small"
          variant={index === 0 ? 'primary' : 'outline'}
          onClick={() =>
            trackAmountBannerCtaClick(cta.text, config.variant, placement)
          }
        >
          {cta.text}
        </Button>
      ))}
    </Actions>
  </Root>
);
