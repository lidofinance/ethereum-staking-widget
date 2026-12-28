import styles from './faq.module.css';

import type { ReactNode } from 'react';

type FaqAnswerListProps = {
  /** `ol` for steps */
  as?: 'ul' | 'ol';
  children: ReactNode;
};

/** a list inside an answer */
export const FaqAnswerList = ({
  as: ListTag = 'ul',
  children,
}: FaqAnswerListProps) => (
  <ListTag className={styles.answerList}>{children}</ListTag>
);
