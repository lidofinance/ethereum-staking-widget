/** a page in the navigation */
export type PageRoute = {
  name: string;
  path: string;
  /** also active under this root, e.g. Stake on /stake/* */
  rootActivePath?: string;
  testId: string;
};
