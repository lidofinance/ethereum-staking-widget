/** a path inside one counts too (`tokenIn.chainId`) */
export const isFieldIn = (name: string, fields: readonly string[]) =>
  fields.some((field) => name === field || name.startsWith(`${field}.`));
