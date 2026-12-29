import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Body, Caption, Description } from '@lidofinance/lido-app-ui';

import { getPrettyChainName } from 'modules/web3';
import { FormatPrice } from 'shared/formatters';
import { formatBalance } from 'utils';
import { Loader } from 'shared/components/loader';
import { ChainIcon, TokenChainIcon } from 'shared/components/token-chain-icon';
import { isSameTokenOnChain, type TokenOnChain } from 'utils/token-on-chain';

import { OPTION_SELECTOR, centerInView, moveListboxFocus } from './listbox';
import {
  ChainButton,
  ChainFilter,
  ListCaption,
  Option,
  OptionColumn,
  OptionList,
  PopoverContent,
} from './styles';

import type { TokenSelectorOption } from './token-selector';

type TokenOptionProps = {
  option: TokenSelectorOption;
  isLoading: boolean;
};

const TokenOption = ({ option, isLoading }: TokenOptionProps) => (
  <>
    <TokenChainIcon token={option.tokenLabel} chainId={option.chainId} />
    <OptionColumn>
      <Body as="span" weight="semibold" data-testid="tokenName">
        {option.tokenLabel}
      </Body>
      <Description as="span" color="secondary" data-testid="chainName">
        {getPrettyChainName(option.chainId)}
      </Description>
    </OptionColumn>
    <OptionColumn data-align="end">
      <Loader isLoading={isLoading} variant="text" lines={2} width={64}>
        {option.balance !== undefined && (
          <>
            <Body as="span" weight="semibold" data-testid="tokenAmount">
              {
                formatBalance(option.balance, { decimals: option.decimals })
                  .trimmed
              }
            </Body>
            {option.usdValue !== undefined && (
              <Description as="span" color="secondary" data-testid="usdAmount">
                <FormatPrice amount={option.usdValue} />
              </Description>
            )}
          </>
        )}
      </Loader>
    </OptionColumn>
  </>
);

type TokenSelectorPopoverProps = {
  value: TokenOnChain;
  onSelect: (value: TokenOnChain) => void;
  options: readonly TokenSelectorOption[];
  isLoading: boolean;
  label?: ReactNode;
};

/** Mounted while the popover is open, so the chain filter resets on close */
export const TokenSelectorPopover = ({
  value,
  onSelect,
  options,
  isLoading,
  label,
}: TokenSelectorPopoverProps) => {
  const labelId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const chainFilterRef = useRef<HTMLDivElement>(null);
  const [chainFilter, setChainFilter] = useState<number | null>(null);

  const chainIds = [...new Set(options.map(({ chainId }) => chainId))];
  const visible =
    chainFilter === null
      ? options
      : options.filter(({ chainId }) => chainId === chainFilter);
  const focusStop =
    visible.find((option) => isSameTokenOnChain(option, value)) ?? visible[0];

  // centres the selected token and its chain once, on open
  useLayoutEffect(() => {
    centerInView(
      listRef.current,
      listRef.current?.querySelector<HTMLElement>(
        `${OPTION_SELECTOR}[aria-selected="true"]`,
      ),
    );
    centerInView(
      chainFilterRef.current,
      chainFilterRef.current?.querySelector<HTMLElement>(
        `[data-chain-id="${value.chainId}"]`,
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on open only: later value changes close the popover anyway
  }, []);

  return (
    <PopoverContent>
      {chainIds.length > 1 && (
        <ChainFilter
          ref={chainFilterRef}
          role="group"
          aria-label="Filter by network"
          data-testid="chainFilter"
        >
          <ChainButton
            type="button"
            aria-pressed={chainFilter === null}
            data-testid="chainFilterAll"
            onClick={() => setChainFilter(null)}
          >
            <Body as="span" weight="semibold">
              All
            </Body>
          </ChainButton>
          {chainIds.map((chainId) => (
            <ChainButton
              key={chainId}
              type="button"
              data-chain-id={chainId}
              data-testid={`chainFilter-${chainId}`}
              aria-pressed={chainFilter === chainId}
              aria-label={getPrettyChainName(chainId)}
              onClick={() => setChainFilter(chainId)}
            >
              <ChainIcon chainId={chainId} width={24} height={24} />
            </ChainButton>
          ))}
        </ChainFilter>
      )}

      {label && (
        <ListCaption>
          <Caption id={labelId} color="tertiary">
            {label}
          </Caption>
        </ListCaption>
      )}

      <OptionList
        ref={listRef}
        role="listbox"
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : 'Tokens'}
        onKeyDown={moveListboxFocus}
      >
        {visible.map((option) => (
          <Option
            key={`${option.chainId}-${option.token}`}
            type="button"
            role="option"
            data-testid={`${option.tokenLabel}-${option.chainId}`}
            aria-selected={isSameTokenOnChain(option, value)}
            tabIndex={option === focusStop ? 0 : -1}
            onClick={() =>
              onSelect({ token: option.token, chainId: option.chainId })
            }
          >
            <TokenOption option={option} isLoading={isLoading} />
          </Option>
        ))}
      </OptionList>
    </PopoverContent>
  );
};
