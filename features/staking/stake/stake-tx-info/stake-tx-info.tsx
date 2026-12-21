import { DataList, DataListRow } from '@lidofinance/lido-app-ui';

import { DATA_UNAVAILABLE } from 'consts/text';
import { FormatPercent, FormatToken } from 'shared/formatters';
import { Collapse } from 'shared/motion';
import { Loader } from 'shared/components/loader';

import { useStakeRouteState } from '../stake-form-context';
import { useProtocolFee } from '../use-protocol-fee';

export const StakeTxInfo = () => {
  const { data: protocolFee, isLoading: isFeeLoading } = useProtocolFee();
  const { info } = useStakeRouteState();
  const liquidity = info?.availableLiquidity;

  return (
    <DataList dataTestId={{ root: 'stakeFormInfo' }}>
      <Collapse
        open={liquidity !== undefined}
        gapAfter="var(--lido-app-ui-space-16)"
      >
        {liquidity !== undefined && (
          <DataListRow
            label="Available liquidity"
            dataTestId={{
              root: 'availableLiquidity',
              value: 'availableLiquidityValue',
            }}
            value={<FormatToken amount={liquidity} symbol="wstETH" />}
          />
        )}
      </Collapse>
      <DataListRow
        label="Reward fee"
        dataTestId={{ root: 'lidoFee', value: 'lidoFeeValue' }}
        info="Please note: this fee applies to staking rewards only, and is NOT taken from your staked amount."
        value={
          <Loader isLoading={isFeeLoading}>
            {protocolFee ? (
              <FormatPercent
                value={protocolFee.totalFeePercent}
                decimals="percent"
              />
            ) : (
              DATA_UNAVAILABLE
            )}
          </Loader>
        }
      />
    </DataList>
  );
};
