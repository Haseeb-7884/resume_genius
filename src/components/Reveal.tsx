'use client';

import { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface Props {
  children: ReactNode;
  delay?: number;
  className?: string;
  // 'up' (default) for standalone sections; 'none' just fades, for grid
  // items where a bunch of siblings sliding in from slightly different
  // scroll positions would look staggered/messy instead of unified.
  y?: number;
}

// Scroll-reveal wrapper used across the homepage below the hero (which has
// its own GSAP entrance instead — see HeroSection). `whileInView` + `once`
// means each section animates in the first time it crosses into view and
// then leaves it alone — no re-triggering on scroll-back, which gets
// distracting fast on a marketing page. Respects prefers-reduced-motion via
// Framer's own hook rather than duplicating a media query.
export default function Reveal({ children, delay = 0, className, y = 20 }: Props) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.55, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      {children}
    </motion.div>
  );
}
