import { useSyncExternalStore } from 'react';

// Chrome Web Store id of a wallet-proxying extension that adds its own CoW partner fee
export const FEE_EXTENSION_SCRIPT_ORIGIN =
  'chrome-extension://gacgndbocaddlemdiaadajmlggabdeod/';

type AppendTarget = { appendChild: (child: never) => unknown };

// the extension wraps appendChild on every page: the native call throws inside the wrapper,
// so the error stack carries the wrapper's script URL
export const readAppendChildErrorStack = (
  createElement: () => AppendTarget,
): string => {
  try {
    createElement().appendChild(null as never);
    return '';
  } catch (error) {
    return error instanceof Error ? (error.stack ?? '') : '';
  }
};

export const hasFeeExtensionFrames = (stack: string): boolean =>
  stack.includes(FEE_EXTENSION_SCRIPT_ORIGIN);

let detected: boolean | undefined;

// the extension injects at document_start, before the app: one probe is enough
export const isFeeExtensionDetected = (): boolean => {
  if (typeof document === 'undefined') return false;
  detected ??= hasFeeExtensionFrames(
    readAppendChildErrorStack(() => document.createElement('div')),
  );
  return detected;
};

const noUnsubscribe = () => {};
const noSubscription = () => noUnsubscribe;

// false on the server and during hydration, the probe result after it
export const useIsFeeExtensionDetected = (): boolean =>
  useSyncExternalStore(noSubscription, isFeeExtensionDetected, () => false);
