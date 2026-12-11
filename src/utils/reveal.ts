import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function startReveals() {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    for (const element of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
      if (element.getBoundingClientRect().top < window.innerHeight) continue;
      gsap.from(element, {
        opacity: 0.25, y: 24, duration: 0.65, ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 92%', once: true },
        clearProps: 'opacity,transform',
      });
    }
  });
}
