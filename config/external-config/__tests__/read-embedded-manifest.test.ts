import { readEmbeddedManifest } from '../read-embedded-manifest';

const stubElementText = (text: string | null | undefined) => {
  vi.stubGlobal('document', {
    getElementById: (id: string) =>
      id === 'config-manifest' && text !== undefined
        ? { textContent: text }
        : null,
  });
};

describe('readEmbeddedManifest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('parses the embedded manifest', () => {
    stubElementText(' {"1":{"config":{}}} ');
    expect(readEmbeddedManifest()).toEqual({ '1': { config: {} } });
  });

  it('returns undefined without the element', () => {
    stubElementText(undefined);
    expect(readEmbeddedManifest()).toBeUndefined();
  });

  // api down: nginx splices an empty body
  it('returns undefined for an empty element', () => {
    stubElementText('');
    expect(readEmbeddedManifest()).toBeUndefined();
  });

  // dev serve without SSI, or a broken splice
  it('returns undefined for non-JSON content', () => {
    stubElementText('<!--#include virtual="/__ssi/config-manifest" -->');
    expect(readEmbeddedManifest()).toBeUndefined();
  });

  it('returns undefined outside the browser', () => {
    expect(readEmbeddedManifest()).toBeUndefined();
  });
});
