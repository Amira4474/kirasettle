import { useEffect, type RefObject } from 'react'

/**
 * Fades in every [data-reveal] element inside `rootRef` as it scrolls into view.
 *
 * The root gets the .reveal-ready class only here, after React has mounted, so
 * without JavaScript (or without IntersectionObserver, as in tests) nothing is
 * ever hidden. The styles live in index.css.
 */
export function useScrollReveal(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target) // reveal once, then stop watching
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
    )

    root.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element))
    root.classList.add('reveal-ready')

    return () => {
      observer.disconnect()
      root.classList.remove('reveal-ready')
    }
  }, [rootRef])
}
