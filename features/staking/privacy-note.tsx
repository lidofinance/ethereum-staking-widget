import { Caption, TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';

export const PrivacyNote = () => (
  <Caption color="tertiary" data-testid="legal-disclaimer">
    Your privacy matters. We use cookieless analytics and collect only
    anonymized data for improvements. Cookies are used for functionality only.
    For more info read{' '}
    <TextLink href={`${config.rootOrigin}/privacy-notice`}>
      Privacy Notice
    </TextLink>
    .
  </Caption>
);
