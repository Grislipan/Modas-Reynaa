'use client';

import { useMemo } from 'react';
import { encodeCode128B } from '@/lib/barcode';

interface BarcodeGraphicProps {
  value: string;
  height?: number;
  className?: string;
  id?: string;
}

export function BarcodeGraphic({
  value,
  height = 54,
  className = '',
  id,
}: BarcodeGraphicProps) {
  const { text, modules } = useMemo(() => encodeCode128B(value), [value]);
  const quietZone = 10;
  const totalWidth = modules.length + quietZone * 2;

  const rects = useMemo(() => {
    const bars: Array<{ x: number; w: number }> = [];
    let i = 0;
    while (i < modules.length) {
      if (modules[i] === '1') {
        const start = i;
        while (i < modules.length && modules[i] === '1') i++;
        bars.push({ x: quietZone + start, w: i - start });
      } else {
        i++;
      }
    }
    return bars;
  }, [modules]);

  return (
    <div
      className={`inline-flex flex-col items-center justify-center bg-white text-black px-3 py-2 rounded-xl border border-purple-200/80 ${className}`}
    >
      <svg
        id={id}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="w-full max-w-[240px] h-12"
        role="img"
        aria-label={`Código de barras ${text}`}
        shapeRendering="crispEdges"
      >
        <rect x={0} y={0} width={totalWidth} height={height} fill="#FFFFFF" />
        {rects.map((b, idx) => (
          <rect
            key={idx}
            x={b.x}
            y={2}
            width={b.w}
            height={height - 4}
            fill="#000000"
          />
        ))}
      </svg>
      <span className="text-[11px] font-mono font-bold tracking-[0.18em] text-black mt-1 select-all">
        {text}
      </span>
    </div>
  );
}
