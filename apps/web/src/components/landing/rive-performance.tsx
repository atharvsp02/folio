'use client';

import { useEffect, useRef } from 'react';
import { Alignment, Fit, Layout, Rive, RuntimeLoader } from '@rive-app/canvas';

/**
 * Renders the exact Accretion Rive animation (`accretion_animations.riv`)
 * inside the "Performance that scales with you" bento card using self-hosted WASM.
 */
export function RivePerformance() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let instance: Rive | null = null;
    let cancelled = false;

    RuntimeLoader.setWasmUrl('/accretion/rive.wasm');

    const init = () => {
      if (cancelled || !canvas) return;
      instance = new Rive({
        src: '/accretion/media/KZhPihQ3dEtrxtgXu3eoov7Hkk.riv',
        canvas,
        autoplay: true,
        stateMachines: 'State Machine 1',
        layout: new Layout({
          fit: Fit.Cover,
          alignment: Alignment.Center,
        }),
        onLoad: () => {
          instance?.resizeDrawingSurfaceToCanvas();
        },
      });
    };

    init();

    const ro = new ResizeObserver(() => {
      instance?.resizeDrawingSurfaceToCanvas();
    });
    ro.observe(canvas);

    return () => {
      cancelled = true;
      ro.disconnect();
      instance?.cleanup();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full block"
      aria-label="Performance scaling visualization"
    />
  );
}
