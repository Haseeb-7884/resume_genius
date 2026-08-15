'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export interface FaqItem {
  q: string;
  a: string;
}

// Single-open accordion — opening one closes whatever else was open, which
// keeps a question-heavy page like this from turning into a wall of text
// if someone clicks through all of them. Height is animated via Framer's
// `AnimatePresence`/auto-height trick (animate to a measured `auto` isn't
// natively supported by the DOM, so this animates a wrapper's opacity +
// max-height instead — simpler than measuring each answer's real height
// and avoids a layout-thrash useEffect just for this).
export default function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="text-left border-t border-line">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={item.q} className="border-b border-line">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              className="w-full flex items-center justify-between gap-4 text-left py-5 group"
              aria-expanded={isOpen}
            >
              <span className="font-semibold text-graphite group-hover:text-accent transition">{item.q}</span>
              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.25 }}
                className="shrink-0 text-muted"
              >
                <ChevronDown className="w-4 h-4" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <p className="text-sm text-muted leading-relaxed pb-5">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
