/** the param's value when the URL has it once; a repeated param reads as absent */
export const getSingleQueryParam = (
  searchParams: URLSearchParams,
  key: string,
): string | undefined => {
  const values = searchParams.getAll(key);
  return values.length === 1 ? values[0] : undefined;
};
