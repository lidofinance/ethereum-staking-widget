import { FC } from 'react';
import { PageContent } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { SettingsForm } from 'features/settings/settings-form';
import { getDefaultStaticProps } from 'utilsApi/get-default-static-props';

const Settings: FC = () => {
  return (
    <PageContent variant="narrow">
      <SettingsForm />
    </PageContent>
  );
};

export const getStaticProps = getDefaultStaticProps('/settings', async () => {
  if (!config.ipfsMode) return { notFound: true };

  return { props: {} };
});

export default Settings;
