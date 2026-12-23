import styles from './lend.module.css';

import type { LendPageId } from './routing/pages';

export { Lend } from './lend';
// what the router needs to tell a Lend page from a 404
export { getLendPage } from './routing';
export { getLendPageMeta } from './seo';

/** the width and paddings of a Lend page, for the page container */
export const getLendPageClassName = (page: LendPageId) =>
  page === 'catalog' ? `${styles.page} ${styles.catalogPage}` : styles.page;
