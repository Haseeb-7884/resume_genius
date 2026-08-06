'use client';

import { useEffect, useRef, useState } from 'react';
import TemplateRenderer from '@/components/templates/TemplateRenderer';
import { ResumeData } from '@/lib/resumeTypes';
import { TemplateStyleConfig } from '@/lib/templateStyle';

// Real templates are fixed-size print pages (8.5in x 11in). Scaling them
// down into a small gallery card needs the actual rendered width of the
// card (which is fluid across breakpoints), so this measures its own
// container and picks a scale that fits — same page, same data pipeline
// as the resume editor/print page/admin preview, just shrunk to thumbnail
// size instead of hand-drawn placeholder shapes that could drift from
// what the template actually looks like.
const PAGE_WIDTH_PX = 816; // 8.5in @ 96dpi
const PAGE_HEIGHT_PX = 1056; // 11in @ 96dpi

interface Props {
  data: ResumeData;
  style?: TemplateStyleConfig;
}

export default function TemplatePreviewThumbnail({ data, style }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.32);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const width = el.offsetWidth;
      if (width > 0) setScale(width / PAGE_WIDTH_PX);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden bg-white"
      style={{ height: PAGE_HEIGHT_PX * scale }}
    >
      <div style={{ width: PAGE_WIDTH_PX, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <TemplateRenderer data={data} style={style} />
      </div>
    </div>
  );
}
