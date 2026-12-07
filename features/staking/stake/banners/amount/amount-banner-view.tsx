import { BodyLarge, Body, Button, CloseButton } from '@lidofinance/lido-app-ui';

import {
  trackAmountBannerCtaClick,
  type AmountBannerConfig,
  type AmountBannerPlacement,
} from 'shared/banners/amount-banners';

import { Actions, Glow, Head, Root, Text } from './styles';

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
    <Glow aria-hidden />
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
