export type AmountBannerABVariant = 'A' | 'B';

export type AmountBannerCta = {
  text: string;
  href: string;
};

export type AmountBannerConfig = {
  variant: AmountBannerABVariant;
  heading: string;
  body: string;
  ctas: AmountBannerCta[];
};
