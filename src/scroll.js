import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger and Lenis share one clock. */
export function initScroll(reduce) {
  if (reduce) return null; // native scrolling for reduced motion
  // Phones and tablets: native scrolling. Lenis doesn't smooth touch anyway, but it still read the scroll position on
  // every scroll event and ran a second ScrollTrigger update, which cost about a fifth of each frame on a mid-range phone.
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) return null;
  const lenis = new Lenis({ autoRaf: false, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
