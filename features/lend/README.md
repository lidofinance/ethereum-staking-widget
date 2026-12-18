# Lend access and routes

The header keeps the external Lend link. The existing `disabled` and
`showNew` flags still control the link and badge. No internal pages or actions
are enabled in this build. A direct request for `/lend` or any market returns 404. The SPA and IPFS show the same not-found page.

## Publication

[`routing/pages.ts`](./routing/pages.ts) lists public pages. Each
entry requires a screen in [`screens.ts`](./screens.ts). The catalog uses
`/lend` and markets use `/lend/markets/<id>`.
The catalog is the only candidate for a product home page. Without it,
`?product=lend` retains its existing external-link behavior.

App code imports from `features/lend`. The one exception is the prerender
pipeline, which reads published route metadata from [seo.ts](./seo.ts).
Vite follows even dynamic imports while loading its config, before app aliases
are available. Keep this entry point limited to data and relative imports.

The same list supplies exact static paths, page text, preview metadata and
sitemap entries through the widget's prerender pipeline. The list applies to
**every deployment of the image**. Keep it empty until the deployment strategy
is agreed. A dev-only release needs separate handling for private routes and
indexing. Runtime restrictions cannot remove published HTML or JS.

## Proposed manifest policy

An example of a closed policy under `products.lend.internal`:

```json
{
  "version": 1,
  "disabled": true,
  "hideCatalog": true,
  "pauseNewRisk": true,
  "disabledMarkets": [],
  "disabledActions": []
}
```

All six fields are required. The widget merges network overrides before
validation. Arrays replace the corresponding base arrays. Missing, malformed
or unknown policies grant no access. Keep restrictions specific to each
network. Do not rely on the union of two lists.

The initial embedded or bundled manifest, QA overrides, IPFS, Ledger Live and
a failed refresh cannot enable internal pages. A successful response may
still come from a cache or fallback. Before connecting any signing flow,
propagate the source and verify freshness against an agreed limit. The widget
polls every minute and the API allows stale responses on errors for 1200
seconds. Polling alone provides no shutdown deadline.

Hiding the catalog leaves eligible direct market links usable. Pausing risk
allows only actions explicitly marked as available during a pause. Disabling
a market or the product also blocks exits. Action rules default to empty.
Recheck all prerequisites immediately before signing and keep tracking
already submitted transactions independently.
