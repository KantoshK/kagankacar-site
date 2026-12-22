import { useEffect } from 'react';

let lockCount = 0;
let savedBodyOverflow = '';
let savedHtmlOverflow = '';
let savedBodyPosition = '';
let savedBodyWidth = '';
let savedBodyTop = '';
let scrollYPosition = 0;

/**
 * Custom hook to lock body scrolling when a modal / overlay is open.
 */
export function useLockBodyScroll(isOpen: boolean = true) {
  useEffect(() => {
    if (!isOpen) return;

    if (lockCount === 0) {
      scrollYPosition = window.scrollY || window.pageYOffset || 0;
      savedBodyOverflow = document.body.style.overflow;
      savedHtmlOverflow = document.documentElement.style.overflow;
      savedBodyPosition = document.body.style.position;
      savedBodyWidth = document.body.style.width;
      savedBodyTop = document.body.style.top;

      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = `-${scrollYPosition}px`;
    }

    lockCount++;

    return () => {
      lockCount = Math.max(0, lockCount - 1);

      if (lockCount === 0) {
        document.documentElement.style.overflow = savedHtmlOverflow;
        document.body.style.overflow = savedBodyOverflow;
        document.body.style.position = savedBodyPosition;
        document.body.style.width = savedBodyWidth;
        document.body.style.top = savedBodyTop;

        window.scrollTo(0, scrollYPosition);
      }
    };
  }, [isOpen]);
}

