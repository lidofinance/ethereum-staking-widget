import { useEffect, useState, type ReactNode, type RefObject } from 'react';

import { useInpageNavigation } from 'providers/inpage-navigation';

import { FaqDrawer } from '../faq';

// '#faq' and every '#faq-…' item hash open the drawer
export const isFaqHash = (hash?: string) =>
  !!hash && (hash === 'faq' || hash.startsWith('faq-'));

type VaultFaqProps = {
  children: ReactNode;
  // a CtaBar beside the FAQ button, on tablets and phones
  bar?: ReactNode;
  // the bar hides while this element is on screen
  hideBarWhileVisible?: RefObject<Element | null>;
};

export const VaultFaq = ({
  children,
  bar,
  hideBarWhileVisible,
}: VaultFaqProps) => {
  const { hashNav, resetInpageAnchor } = useInpageNavigation();
  const isHashOpen = isFaqHash(hashNav);
  const [isOpen, setIsOpen] = useState(isHashOpen);

  useEffect(() => {
    if (isHashOpen) setIsOpen(true);
  }, [isHashOpen, hashNav]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    // a closed drawer must not reopen on the next render
    if (!open && isHashOpen) resetInpageAnchor();
  };

  return (
    <FaqDrawer
      open={isOpen}
      onOpenChange={handleOpenChange}
      bar={bar}
      hideBarWhileVisible={hideBarWhileVisible}
    >
      {children}
    </FaqDrawer>
  );
};
