import { useRef, useState, type MouseEvent } from 'react';
import { Popover, Typography } from '@lidofinance/lido-app-ui';

import { DATA_UNAVAILABLE } from 'consts/text';
import { useCrossStakingChainPosition } from 'modules/web3';
import { FormatPercent, FormatPrice, FormatToken } from 'shared/formatters';
import { useLidoApr } from 'shared/hooks';
import { Loader } from 'shared/components/loader';
import { toMotionState } from 'shared/motion';
import { useDelayedShow } from 'shared/hooks';

import { PositionPopover } from './position-popover';
import {
  ChevronDown,
  PositionAmount,
  PositionAPR,
  PositionGrid,
  PositionTitle,
} from './styles';

export const StakedPosition = () => {
  const [isPositionOpen, setIsPositionOpen] = useState(false);
  // a portal: anchors to the trigger from here
  const triggerRef = useRef<HTMLButtonElement>(null);

  // 'eth' sort gates on the wstETH rate whenever wstETH is held,
  // so the total never shows without its wstETH part
  const {
    data: position,
    isLoading: isPositionLoading,
    isError,
    isIncomplete,
  } = useCrossStakingChainPosition({ sort: 'usd', tokenList: 'staked' });
  const { data: aprData, isLoading: isAprLoading } = useLidoApr();

  const shouldShow = useDelayedShow([isPositionLoading, isAprLoading]);
  const hasPosition = !!position && position.totalEthValue > 0n;
  // zero is a fact only when every balance was read
  const isUnavailable = !hasPosition && (isError || isIncomplete);

  const shouldShowPosition = hasPosition && isPositionOpen;

  return (
    <>
      <PositionGrid
        // nothing to open without a position: no control then
        as={hasPosition ? 'button' : 'div'}
        // inside the forms: Enter in a field must submit, not toggle this
        type={hasPosition ? 'button' : undefined}
        data-state={toMotionState(shouldShow)}
        onClick={(event: MouseEvent<HTMLElement>) => {
          event.preventDefault();
          if (hasPosition) setIsPositionOpen(!isPositionOpen);
        }}
        ref={triggerRef}
        data-clickable={hasPosition ? 'true' : 'false'}
        data-toggled={isPositionOpen ? 'true' : 'false'}
        data-testid="stakedPosition"
      >
        <PositionTitle data-testid="positionTitle">
          Staked position{' '}
          {hasPosition && (
            <ChevronDown data-toggled={isPositionOpen ? 'true' : 'false'} />
          )}
        </PositionTitle>
        <PositionAmount data-testid="stakedPositionAmount">
          <Loader width="40px" isLoading={isPositionLoading}>
            {!hasPosition ? (
              <Typography
                as="span"
                variant="inherit"
                color="tertiary"
                data-testid={isUnavailable ? undefined : 'noPosition'}
              >
                {isUnavailable ? DATA_UNAVAILABLE : 'No position'}
              </Typography>
            ) : (
              <>
                <FormatToken
                  showAmountTip={false}
                  amount={position?.totalEthValue}
                  symbol="ETH"
                />
                &nbsp;&nbsp;
                <Typography
                  as="span"
                  color="secondary"
                  variant="description"
                  weight="regular"
                >
                  <FormatPrice amount={position?.totalUsdValue} />
                </Typography>
              </>
            )}
          </Loader>
        </PositionAmount>
        <PositionAPR data-testid="lidoAprHeader">
          {aprData?.data?.smaApr && (
            <FormatPercent decimals="percent" value={aprData.data.smaApr} />
          )}{' '}
          APR
        </PositionAPR>
      </PositionGrid>
      {hasPosition && (
        <Popover
          aria-label="Position details"
          open={shouldShowPosition}
          onClose={() => setIsPositionOpen(false)}
          anchorRef={triggerRef}
          dataTestId={{ root: 'positionPopover' }}
        >
          <PositionPopover position={position} />
        </Popover>
      )}
    </>
  );
};
