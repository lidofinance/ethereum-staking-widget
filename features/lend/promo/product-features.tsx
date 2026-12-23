import {
  Badge,
  Body,
  BodyLarge,
  Stack,
  Tooltip,
} from '@lidofinance/lido-app-ui';

import { fallbackExit, guardianCouncil, turbulenceControls } from 'assets/lend';

import styles from './promo.module.css';

const PRODUCT_FEATURES = [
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

/** the features as cards, next to the catalog */
export const FeatureList = () => (
  <ul className={styles.featureList}>
    {PRODUCT_FEATURES.map(({ icon, title, description }) => (
      <li key={title} className={styles.feature}>
        <img height={64} alt="" src={icon} />
        <Stack gap={4}>
          <BodyLarge weight="semibold" className={styles.featureTitle}>
            {title}
          </BodyLarge>
          <Body color="secondary" className={styles.featureDescription}>
            {description}
          </Body>
        </Stack>
      </li>
    ))}
  </ul>
);

/** the features as pills with a tooltip, on a market page */
export const ProductFeatures = () => (
  <div className={styles.featurePills}>
    <BodyLarge as="span" color="secondary">
      Product features
    </BodyLarge>
    {PRODUCT_FEATURES.map(({ icon, title, description }) => (
      <Tooltip
        key={title}
        className={styles.hint}
        tabIndex={0}
        position="top"
        width={289}
        content={description}
      >
        <Badge
          className={styles.featurePill}
          icon={
            <img
              className={styles.featurePillIcon}
              width={24}
              height={24}
              alt=""
              src={icon}
            />
          }
        >
          {title}
        </Badge>
      </Tooltip>
    ))}
  </div>
);
