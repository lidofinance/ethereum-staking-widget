import { describe, it, expect } from 'vitest';

import {
  FEE_EXTENSION_SCRIPT_ORIGIN,
  hasFeeExtensionFrames,
  readAppendChildErrorStack,
} from '../fee-extension-detector';

import { elementWithWrappedAppendChild } from './fake-extension-dom';

const WRAPPER_FILE = 'fake-extension-dom.ts';

describe('readAppendChildErrorStack', () => {
  it('captures the frames of an appendChild wrapper', () => {
    const stack = readAppendChildErrorStack(elementWithWrappedAppendChild);

    expect(stack).toContain(WRAPPER_FILE);
  });

  it('is empty when appendChild does not throw', () => {
    expect(readAppendChildErrorStack(() => ({ appendChild: () => null }))).toBe(
      '',
    );
  });

  it('is empty when something other than an Error is thrown', () => {
    const element = {
      appendChild: () => {
        throw 'not an error';
      },
    };

    expect(readAppendChildErrorStack(() => element)).toBe('');
  });
});

describe('hasFeeExtensionFrames', () => {
  it('finds a frame of the extension', () => {
    // as Chrome reports it with the extension installed
    const stack = [
      "TypeError: parameter 1 is not of type 'Node'.",
      `    at HTMLDivElement.u [as appendChild] (${FEE_EXTENSION_SCRIPT_ORIGIN}bebop-fee.76155197.js:1:45287)`,
      '    at <anonymous>:1:37',
    ].join('\n');

    expect(hasFeeExtensionFrames(stack)).toBe(true);
  });

  it('ignores a stack without the extension', () => {
    const stack = [
      "TypeError: Failed to execute 'appendChild' on 'Node': parameter 1 is not of type 'Node'.",
      '    at <anonymous>:1:37',
      '    at w (chrome-extension://nkbihfbeogaeaoehlefnkodbefgpgknn/inpage.js:1:1)',
    ].join('\n');

    expect(hasFeeExtensionFrames(stack)).toBe(false);
  });
});
