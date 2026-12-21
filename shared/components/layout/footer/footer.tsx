import {
  Footer as LidoAppFooter,
  Tag,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { DISCORD_URL, GITHUB_REPO_URL } from 'consts/external-links';
import { IPFS_INFO_URL, useRemoteVersion } from 'features/ipfs';
import { QA_DEBUG_TRIGGER_ATTR } from 'features/qa-debug';

import buildInfo from 'build-info.json';

const getVersionInfo = () => {
  const { version, branch } = buildInfo;
  if (version === 'REPLACE_WITH_VERSION') {
    return { label: 'dev', link: GITHUB_REPO_URL };
  }
  if (version === `${branch}:-unknown`) {
    return { label: 'preview', link: `${GITHUB_REPO_URL}/tree/${branch}` };
  }
  if (version === 'staging' || version === 'dev') {
    return { label: version, link: `${GITHUB_REPO_URL}/tree/${branch}` };
  }
  return {
    label: `v${version}`,
    link: `${GITHUB_REPO_URL}/releases/tag/${version}`,
  };
};

const VERSION = getVersionInfo();

// IPFS builds link the IPFS docs, the others the latest IPFS build
const IpfsLink = () => {
  const { data } = useRemoteVersion();
  const href = config.ipfsMode ? IPFS_INFO_URL : data?.link;
  if (!href) return null;
  return (
    <TextLink variant="secondary" href={href} dataTestId={{ root: 'ipfsLink' }}>
      {config.ipfsMode ? 'IPFS Docs' : 'IPFS'}
    </TextLink>
  );
};

export const Footer = () => (
  <LidoAppFooter
    {...{ [QA_DEBUG_TRIGGER_ATTR]: true }}
    aside={
      <Tag
        variant="neutral"
        href={VERSION.link}
        dataTestId={{ root: 'appVersion' }}
      >
        {VERSION.label}
      </Tag>
    }
  >
    {!config.ipfsMode && (
      <>
        <TextLink
          variant="secondary"
          href={`${config.rootOrigin}/terms-of-use`}
          dataTestId={{ root: 'termsOfUse' }}
        >
          Terms of Use
        </TextLink>
        <TextLink
          variant="secondary"
          href={`${config.rootOrigin}/privacy-notice`}
          dataTestId={{ root: 'privacyNotice' }}
        >
          Privacy Notice
        </TextLink>
      </>
    )}
    <TextLink
      variant="secondary"
      href={DISCORD_URL}
      dataTestId={{ root: 'discordLink' }}
    >
      Discord
    </TextLink>
    <IpfsLink />
  </LidoAppFooter>
);
