import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { SignedOrderModal } from '../signed-order-modal';

import type { SignedOrderModalState } from '../use-signed-order-modal';

// components are called as functions: the consent checkbox state lives here
const consent = vi.hoisted(() => ({ isRiskAccepted: false }));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useId: () => 'title-id',
    useState: () => [
      consent.isRiskAccepted,
      (next: boolean) => {
        consent.isRiskAccepted = next;
      },
    ],
  };
});

type AnyElement = ReactElement<Record<string, unknown>>;

const findByTestId = (node: unknown, testId: string): AnyElement | null => {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findByTestId(child, testId);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement(node)) return null;

  const element = node as AnyElement;
  if (element.props['data-testid'] === testId) return element;
  return findByTestId(Object.values(element.props), testId);
};

const handlers = () => ({
  onClose: vi.fn(),
  onRetry: vi.fn(),
  onSubmitAnyway: vi.fn(),
});

const renderStage = (
  state: SignedOrderModalState,
  props = handlers(),
): ReactNode => {
  const modal = SignedOrderModal({ ...props, state }) as AnyElement;
  const content = (modal.props.children as unknown[]).find(isValidElement) as
    AnyElement | undefined;
  if (!content) return null;

  // only the mismatch content is a component of its own: it holds the consent
  return state.stage === 'mismatch'
    ? (content.type as unknown as (props: unknown) => ReactNode)(content.props)
    : content;
};

const MISMATCH: SignedOrderModalState = {
  open: true,
  stage: 'mismatch',
  showId: 1,
};

beforeEach(() => {
  consent.isRiskAccepted = false;
});

describe('SignedOrderModal: mismatch', () => {
  it('"Continue anyway" stays disabled until the risk is accepted', () => {
    const tree = renderStage(MISMATCH);

    const submit = findByTestId(tree, 'signedOrderSubmitAnyway');
    expect(submit?.props.disabled).toBe(true);

    const checkbox = findByTestId(tree, 'signedOrderConsent');
    (checkbox?.props.onChange as (event: unknown) => void)({
      target: { checked: true },
    });

    const accepted = renderStage(MISMATCH);
    expect(
      findByTestId(accepted, 'signedOrderSubmitAnyway')?.props.disabled,
    ).toBe(false);
  });

  it('"Continue anyway" calls its handler, the mismatch stage has no other button', () => {
    consent.isRiskAccepted = true;
    const props = handlers();
    const tree = renderStage(MISMATCH, props);

    (
      findByTestId(tree, 'signedOrderSubmitAnyway')?.props.onClick as () => void
    )();

    expect(props.onSubmitAnyway).toHaveBeenCalledOnce();
    expect(props.onClose).not.toHaveBeenCalled();
    expect(findByTestId(tree, 'signedOrderCancel')).toBeNull();
  });

  it('each mismatch shown gets a fresh consent checkbox', () => {
    const modal = SignedOrderModal({
      ...handlers(),
      state: { ...MISMATCH, showId: 7 },
    }) as AnyElement;
    const content = (modal.props.children as unknown[]).find(isValidElement) as
      AnyElement | undefined;

    expect(content?.key).toBe('7');
  });
});

describe('SignedOrderModal: other stages', () => {
  it('a failed check offers only "Try again"', () => {
    const props = handlers();
    const tree = renderStage(
      { open: true, stage: 'unverified', showId: 1 },
      props,
    );

    expect(findByTestId(tree, 'signedOrderSubmitAnyway')).toBeNull();
    (findByTestId(tree, 'signedOrderRetry')?.props.onClick as () => void)();
    expect(props.onRetry).toHaveBeenCalledOnce();
  });

  it('a running check offers no action', () => {
    const tree = renderStage({ open: true, stage: 'verifying', showId: 1 });

    expect(findByTestId(tree, 'signedOrderSubmitAnyway')).toBeNull();
    expect(findByTestId(tree, 'signedOrderRetry')).toBeNull();
  });

  it('closing the modal calls onClose', () => {
    const props = handlers();
    const modal = SignedOrderModal({ ...props, state: MISMATCH }) as AnyElement;

    expect(modal.props.onClose).toBe(props.onClose);
  });
});
