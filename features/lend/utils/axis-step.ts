/** a "nice" axis step for the number of steps: 1, 2 or 5 times a power of ten */
export const getAxisStep = (maxValue: number, stepCount: number) => {
  if (!maxValue) return 1;
  const rawStep = maxValue / stepCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const niceStep =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return niceStep * magnitude;
};
