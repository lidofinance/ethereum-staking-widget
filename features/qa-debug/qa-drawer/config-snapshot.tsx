import { FC } from 'react';
import {
  Accordion,
  Body,
  Button,
  Stack,
  toast,
} from '@lidofinance/lido-app-ui';

import { config, useConfig } from 'config';
import { readEmbeddedManifest } from 'config/external-config';

import { CodeBlock } from './styles';

const stringify = (value: unknown): string =>
  JSON.stringify(
    value,
    (_, v: unknown) => (typeof v === 'bigint' ? v.toString() : v),
    2,
  );

type CopyButtonProps = { getText: () => string };

const CopyButton: FC<CopyButtonProps> = ({ getText }) => (
  <Button
    size="small"
    variant="outline"
    onClick={() => {
      void navigator.clipboard.writeText(getText());
      toast({ title: 'Copied to clipboard', status: 'success' });
    }}
  >
    Copy JSON
  </Button>
);

export const ConfigSnapshot: FC = () => {
  const { externalConfig } = useConfig();
  // fetchMeta is a react-query result — not serializable, not config
  const { fetchMeta: _fetchMeta, ...manifest } = externalConfig;

  const snapshots: [string, unknown][] = [
    ['config', config],
    ['window.__env__', window.__env__],
    ['external config (manifest)', manifest],
    // null: no live manifest in the HTML (no configmap file, dev or IPFS)
    ['embedded manifest (SSI)', readEmbeddedManifest() ?? null],
  ];

  return (
    <Accordion title="Config snapshot (read-only)">
      <Stack gap={16}>
        {snapshots.map(([title, value]) => (
          <Stack key={title} gap={8}>
            <Stack direction="row" gap={8} align="center" justify="between">
              <Body as="span">{title}</Body>
              <CopyButton getText={() => stringify(value)} />
            </Stack>
            <CodeBlock>{stringify(value)}</CodeBlock>
          </Stack>
        ))}
      </Stack>
    </Accordion>
  );
};
