import { useEffect, type RefObject } from 'react';

/** Marks each direct child of `ref` with data-offscreen while it is away from the viewport. */
export function useOffscreenPause(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => e.target.toggleAttribute('data-offscreen', !e.isIntersecting)),
      { rootMargin: '100px 0px' },
    );
    Array.from(ref.current?.children ?? []).forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ref]);
}
