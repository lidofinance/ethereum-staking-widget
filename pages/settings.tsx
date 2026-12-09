import { FC } from 'react';

import { config } from 'config';
import { Layout } from 'shared/components';
import { SettingsForm } from 'features/settings/settings-form';
import { getDefaultStaticProps } from 'utilsApi/get-default-static-props';

const Settings: FC = () => {
  return (
    <Layout containerSize="narrow">
      <SettingsForm />
    </Layout>
  );
};

export const getStaticProps = getDefaultStaticProps('/settings', async () => {
  if (!config.ipfsMode) return { notFound: true };

  return { props: {} };
});

export default Settings;
