import { FC, useState } from 'react';
import { parseEther } from 'viem';
import {
  Accordion,
  Caption,
  Input,
  Select,
  Stack,
  type SelectOption,
} from '@lidofinance/lido-app-ui';

import { QA_MOCK_GROUPS, type QaMockDescriptor } from 'consts/qa-keys';

const UNSET = '';

const readMock = (key: string): string => localStorage.getItem(key) ?? UNSET;

const writeMock = (key: string, value: string): void => {
  if (value === UNSET) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
};

// A persisted garbage value would throw inside consumers on next render
// (overrideWithQAMockEther/BigInt invariant) and error-boundary the whole
// app with the drawer unreachable — so invalid input is never written.
const getValueError = (
  mock: QaMockDescriptor,
  value: string,
): string | null => {
  if (value === UNSET) return null;
  switch (mock.type) {
    case 'ether':
      try {
        parseEther(value);
        return null;
      } catch {
        return 'Invalid ETH amount — not saved';
      }
    case 'bigint':
      try {
        BigInt(value);
        return null;
      } catch {
        return 'Invalid wei value (integer expected) — not saved';
      }
    case 'number':
      return isNaN(Number(value)) ? 'Invalid number — not saved' : null;
    case 'json':
      try {
        JSON.parse(value);
        return null;
      } catch {
        return 'Invalid JSON — not saved';
      }
    default:
      return null;
  }
};

type MockControlProps = { mock: QaMockDescriptor };

const toSelectOptions = (values: readonly string[]): SelectOption[] => [
  { value: UNSET, label: '(not set)' },
  ...values.map((option) => ({ value: option, label: option })),
];

const MockControl: FC<MockControlProps> = ({ mock }) => {
  const [value, setValue] = useState(() => readMock(mock.key));
  const [error, setError] = useState<string | null>(null);

  const update = (next: string) => {
    setValue(next);
    const valueError = getValueError(mock, next);
    setError(valueError);
    if (valueError) localStorage.removeItem(mock.key);
    else writeMock(mock.key, next);
  };

  const fieldProps = {
    size: 'small',
    label: mock.label,
    description: mock.description,
    error: error ?? undefined,
  } as const;

  const selectValues =
    mock.type === 'boolean'
      ? ['true', 'false']
      : mock.type === 'enum'
        ? mock.options
        : null;

  return selectValues ? (
    <Select
      {...fieldProps}
      options={toSelectOptions(selectValues)}
      value={value}
      onChange={update}
    />
  ) : (
    <Input
      {...fieldProps}
      value={value}
      placeholder="(not set)"
      onChange={(event) => update(event.currentTarget.value)}
    />
  );
};

export const QaMocksSection: FC = () => (
  <Accordion title="QA mocks (reload to apply)" defaultExpanded>
    <Stack gap={16}>
      {QA_MOCK_GROUPS.map((group) => (
        <Stack key={group.title} gap={12}>
          <Caption color="secondary">{group.title}</Caption>
          {group.mocks.map((mock) => (
            <MockControl key={mock.key} mock={mock} />
          ))}
        </Stack>
      ))}
    </Stack>
  </Accordion>
);
