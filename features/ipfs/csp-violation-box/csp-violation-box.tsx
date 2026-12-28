import { MessageBox, Stack, TextLink } from '@lidofinance/lido-app-ui';

const GATEWAY_CHECKER_URL = 'https://ipfs.github.io/public-gateway-checker/';
const DESKTOP_APP_URL = 'https://github.com/ipfs/ipfs-desktop#ipfs-desktop';

export const CSPViolationBox = () => (
  <MessageBox variant="error" headline="Insufficient Gateway CSP">
    <Stack gap={8}>
      <div>
        RPC requests are blocked by Content Security Policy set by IPFS Gateway
        service you are using.
      </div>
      <div>
        Use another gateway service:{' '}
        <TextLink size="inherit" href={GATEWAY_CHECKER_URL}>
          Public Gateway Checker
        </TextLink>
      </div>
      <div>
        Or install your IPFS Gateway:{' '}
        <TextLink size="inherit" href={DESKTOP_APP_URL}>
          IPFS Desktop
        </TextLink>
      </div>
    </Stack>
  </MessageBox>
);
