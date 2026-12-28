// Live manifest embedded into the HTML by nginx SSI (see index.html);
// undefined when the element is empty or broken
export const readEmbeddedManifest = (): unknown => {
  if (typeof document === 'undefined') return undefined;
  const text = document.getElementById('config-manifest')?.textContent?.trim();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};
