import { TextLink } from '@lidofinance/lido-app-ui';

import { config } from 'config';

import { Disclaimer } from './styles';

export const PrivacyNote = () => (
  <Disclaimer forwardedAs="p" color="tertiary" data-testid="legal-disclaimer">
    Your privacy matters. We use cookieless analytics and collect only
    anonymized data for improvements. Cookies are used for functionality only.
    For more info read{' '}
    <TextLink size="inherit" href={`${config.rootOrigin}/privacy-notice`}>
      Privacy Notice
    </TextLink>
    .
  </Disclaimer>
);
