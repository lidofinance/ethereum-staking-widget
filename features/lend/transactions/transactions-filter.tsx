import { useEffect, useId, useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  IconFilter,
  VisuallyHidden,
} from '@lidofinance/lido-app-ui';

import styles from './transactions.module.css';

export type TransactionsFilterOption = { value: string; label: string };

type TransactionsFilterProps = {
  options: TransactionsFilterOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
};

/** a button that opens a list of checkboxes; a row matches any checked option */
export const TransactionsFilter = ({
  options,
  selected,
  onChange,
}: TransactionsFilterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // a click outside or Escape closes the list
  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        rootRef.current?.contains(event.target)
      )
        return;
      setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer, true);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer, true);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const toggleOption = (value: string, isChecked: boolean) =>
    onChange(
      isChecked
        ? [...selected, value]
        : selected.filter((selectedValue) => selectedValue !== value),
    );

  return (
    <div ref={rootRef} className={styles.filter}>
      <Button
        ref={triggerRef}
        variant="outline"
        size="small"
        iconLeft={<IconFilter width={20} height={20} />}
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
        data-testid="lend-transactions-filter"
      >
        Filter
        {selected.length > 0 && (
          <span className={styles.filterCount}>
            {selected.length}
            <VisuallyHidden> selected</VisuallyHidden>
          </span>
        )}
      </Button>
      {isOpen && (
        <div
          id={menuId}
          role="group"
          aria-label="Filter transactions"
          className={styles.filterMenu}
        >
          {options.map(({ value, label }) => (
            <Checkbox
              key={value}
              className={styles.filterOption}
              label={label}
              checked={selected.includes(value)}
              onChange={(event) => toggleOption(value, event.target.checked)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
