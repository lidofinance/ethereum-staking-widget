import { IconShield, Typography } from '@lidofinance/lido-app-ui';

import { Note } from './styles';

export const SecurityNote = () => (
  <Note>
    <IconShield aria-hidden="true" />
    <Typography as="span" variant="description" color="tertiary">
      Depositor protection extended with Firelight
    </Typography>
  </Note>
);
