import { Caption, Stack } from '@lidofinance/lido-app-ui';

/** what an APR marked with * on the page refers to */
export const AprFootnote = () => (
  <Stack gap={8} data-testid="vault-disclaimer">
    <Caption color="tertiary">
      * APR figures are estimates, not guaranteed, and are subject to change
      based on network conditions.
    </Caption>
    <Caption color="tertiary">
      Rewards may fluctuate and are influenced by factors outside the platform’s
      control, including changes to blockchain protocols and validator
      performance. Past performance does not guarantee future results. Rewards
      are not assured and depend on the specific rules and mechanisms
      established by each underlying blockchain network. Users should conduct
      their own research, seek professional advice, and ensure they understand
      the risks before participating
    </Caption>
  </Stack>
);
