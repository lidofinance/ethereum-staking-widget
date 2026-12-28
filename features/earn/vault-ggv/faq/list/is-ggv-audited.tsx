import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

const BORING_VAULT_URL =
  'https://docs.veda.tech/architecture-and-flow-of-funds/boringvault';
const MACRO_URL = 'https://0xmacro.com/';
const SPEARBIT_URL = 'https://www.cantina.security/web3';
const AUDITS_URL = 'https://github.com/Veda-Labs/boring-vault/tree/main/audit';

export const IsGGVAudited: FC = () => {
  return (
    <FaqItem title="Is GGV audited?" id="is-ggv-audited">
      <Body>
        The GGV vault is built on{' '}
        <TextLink size="inherit" href={BORING_VAULT_URL}>
          Veda&apos;s BoringVault code
        </TextLink>
        , which is the most widely used vault code in DeFi. Veda has
        commissioned audits by{' '}
        <TextLink size="inherit" href={MACRO_URL}>
          0xMacro
        </TextLink>{' '}
        and{' '}
        <TextLink size="inherit" href={SPEARBIT_URL}>
          Spearbit
        </TextLink>
        , which can be found{' '}
        <TextLink size="inherit" href={AUDITS_URL}>
          here
        </TextLink>
        .
      </Body>
    </FaqItem>
  );
};
