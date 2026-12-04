import { DataList, DataListRow } from '@lidofinance/lido-app-ui';

import { DATA_UNAVAILABLE } from 'consts/text';
import { FormatPercent, FormatToken } from 'shared/formatters';
import { useProtocolFee } from 'shared/hooks/use-protocol-fee';

import { Loader } from '../../utils';

import { useStakeRouteState } from '../stake-form-context';

export const StakeTxInfo = () => {
  const { data: protocolFee, isLoading: isFeeLoading } = useProtocolFee();
  const { info } = useStakeRouteState();

  return (
    <DataList dataTestId={{ root: 'stakeFormInfo' }}>
      {info?.availableLiquidity !== undefined && (
        <DataListRow
          label="Available liquidity"
          dataTestId={{
            root: 'availableLiquidity',
            value: 'availableLiquidityValue',
          }}
          value={
            <FormatToken amount={info.availableLiquidity} symbol="wstETH" />
          }
        />
      )}
      <DataListRow
        label="Reward fee"
        data-testid="lidoFee"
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
