import { Helmet } from 'react-helmet-async';
import { PageContent } from '@lidofinance/lido-app-ui';

import { config, useConfig } from 'config';
import { IPFSInfoBox } from 'features/ipfs';
import { SettingsForm } from 'features/settings/settings-form';

import NotFoundPage from './not-found';

/** `/settings`: the RPC settings of the IPFS build; elsewhere behind a QA feature flag */
export default function SettingsPage() {
  const { rpcSettingsPageOnInfraIsEnabled } = useConfig().featureFlags;

  if (!config.ipfsMode && !rpcSettingsPageOnInfraIsEnabled) {
    return <NotFoundPage />;
  }

  return (
    <PageContent variant="narrow">
      <Helmet>
        <title>Settings | Lido</title>
      </Helmet>
      {config.ipfsMode && <IPFSInfoBox />}
      <SettingsForm />
    </PageContent>
  );
}
