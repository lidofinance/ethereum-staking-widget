import { Body, BodyLarge, Stack } from '@lidofinance/lido-app-ui';

import { fallbackExit, guardianCouncil, turbulenceControls } from 'assets/lend';

import { Feature, List, Pill, Pills } from './product-features.styles';
import { Hint } from './styles';

const features = [
  {
    icon: fallbackExit,
    title: 'Fallback exit',
    description:
      'An exit stays open to lenders even if liquidity runs short. Any shortfall can be paid out in borrower collateral, taken from the riskiest positions first.',
  },
  {
    icon: guardianCouncil,
    title: 'Guardian Security Council',
    description:
      'Guardians for each market screen every new collateral deposit for hacked, stolen or illicit funds during a maturation window, before it can be borrowed against. They can never freeze or move assets.',
  },
  {
    icon: turbulenceControls,
    title: 'Turbulence controls',
    description:
      'Per-market safety switches for severe events. A freeze stops new borrowing while lenders can still withdraw, and pause is a time-limited emergency stop. Neither can move user funds.',
  },
];

export const FeatureList = () => (
  <List>
    {features.map(({ icon, title, description }) => (
      <Feature key={title}>
        <img height={64} alt="" src={icon} />
        <Stack gap={4}>
          <BodyLarge weight="semibold">{title}</BodyLarge>
          <Body color="secondary">{description}</Body>
        </Stack>
      </Feature>
    ))}
  </List>
);

export const ProductFeatures = () => (
  <Pills>
    <BodyLarge as="span" color="secondary">
      Product features
    </BodyLarge>
    {features.map(({ icon, title, description }) => (
      <Hint
        key={title}
        tabIndex={0}
        position="top"
        width={289}
        content={description}
      >
        <Pill icon={<img width={24} height={24} alt="" src={icon} />}>
          {title}
        </Pill>
      </Hint>
    ))}
  </Pills>
);
