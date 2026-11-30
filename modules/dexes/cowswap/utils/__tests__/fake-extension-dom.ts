// stand-in for an extension's appendChild wrapper: its frames carry this file's URL,
// as a real wrapper's carry its chrome-extension:// script URL
export const elementWithWrappedAppendChild = () => ({
  appendChild: (child: unknown) => {
    if (child === null) {
      throw new TypeError("parameter 1 is not of type 'Node'.");
    }
    return child;
  },
});
