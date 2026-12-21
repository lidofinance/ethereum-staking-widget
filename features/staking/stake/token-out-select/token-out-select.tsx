import { useMemo } from 'react';
import invariant from 'tiny-invariant';
import { SelectItem } from '@lidofinance/lido-app-ui';
import { useController, useWatch } from 'react-hook-form';

import { getPrettyChainName } from 'modules/web3';
import { TokenChainIcon } from 'shared/components/token-chain-icon';
import {
  TokenDropdown,
  moveListboxFocus,
} from 'shared/components/token-selector';
import { formatTokenAmount } from 'shared/formatters';
import { isSameTokenOnChain } from 'utils/token-on-chain';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { useRouteQuotes } from '../../utils';
import {
  getTokenOutList,
  useStakeRouteState,
  useStakeFormContext,
  useStakingTokenOutList,
} from '../stake-form-context';
import {
  ONE_TOKEN_IN,
  formatRate,
  getTokenOutDescription,
} from './token-out-details';
import { RateLine, TokenOutList } from './styles';

export const TokenOutSelect = () => {
  const { routing } = useStakeRouteState();

  const { control } = useStakeFormContext();
  const tokenIn = useWatch({ control, name: 'tokenIn' });
  const amount = useWatch({ control, name: 'amount' });
  const { field } = useController({ control, name: 'tokenOut' });

  // the same list the form keeps tokenOut to; each option quoted by its route
  const tokenOutList = useStakingTokenOutList();
  const { options, entries } = useMemo(() => {
    const options = getTokenOutList(tokenIn, tokenOutList);
    const entries = options.map((tokenOut) => {
      const route = routing.resolve({ tokenIn, tokenOut });
      invariant(route, 'every token out option must have a stake route');
      return { route, pair: { tokenIn, tokenOut } };
    });
    return { options, entries };
  }, [tokenIn, tokenOutList, routing]);
  const quotes = useRouteQuotes(routing, entries, amount);
  // the rate line: the same quote, for one whole token
  const rates = useRouteQuotes(routing, entries, ONE_TOKEN_IN);
  const tokenInLabel = getTokenSymbol(tokenIn.token);
  const describe = (index: number) => {
    const option = options[index];
    const quote = quotes[index];
    const rate = rates[index];
    invariant(option && quote && rate, 'a quote per option');
    const tokenLabel = getTokenSymbol(option.token);
    return {
      option,
      tokenLabel,
      label: formatTokenAmount(tokenLabel, quote.quote?.amountOut),
      description: getTokenOutDescription(option.token),
      rate: formatRate(tokenInLabel, tokenLabel, rate.quote?.amountOut),
    };
  };

  const value = field.value;
  const selectedIndex = options.findIndex((option) =>
    isSameTokenOnChain(option, value),
  );
  const valueLabel =
    selectedIndex === -1
      ? getTokenSymbol(value.token)
      : describe(selectedIndex).label;
  const focusStop = options[selectedIndex];

  return (
    <TokenDropdown
      value={value}
      label={valueLabel}
      ariaLabel={`Receive ${valueLabel} on ${getPrettyChainName(value.chainId)}`}
      isStatic={options.length === 1}
      popoverLabel="Select token to receive"
      data-testid="receiveDropDown"
      popoverTestId="receivePopover"
    >
      {(close) => (
        <TokenOutList
          role="listbox"
          aria-label="Tokens to receive"
          onKeyDown={moveListboxFocus}
        >
          {options.map((option, index) => {
            const { tokenLabel, label, description, rate } = describe(index);
            const isSelected = isSameTokenOnChain(option, value);
            const isFocusStop = focusStop ? option === focusStop : index === 0;

            return (
              <SelectItem
                key={`${option.chainId}-${option.token}`}
                as="button"
                role="option"
                aria-selected={isSelected}
                tabIndex={isFocusStop ? 0 : -1}
                selected={isSelected}
                labelWeight="semibold"
                dataTestId={{
                  root: `${tokenLabel}-${option.chainId}`,
                  label: 'tokenName',
                  secondaryLabel: 'chainName',
                }}
                icon={
                  <TokenChainIcon
                    token={tokenLabel}
                    chainId={option.chainId}
                    size={24}
                  />
                }
                label={label}
                secondaryLabel={getPrettyChainName(option.chainId)}
                description={
                  (description || rate) && (
                    <>
                      {description}
                      {rate && <RateLine>{rate}</RateLine>}
                    </>
                  )
                }
                onClick={() => {
                  close();
                  field.onChange(option);
                }}
              />
            );
          })}
        </TokenOutList>
      )}
    </TokenDropdown>
  );
};
