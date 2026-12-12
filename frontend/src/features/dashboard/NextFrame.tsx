import { useEffect, useState, type ReactNode } from "react";

/**
 * Draws its children in the frame after the one it first shows in, with an
 * empty box of their height until then, so nothing moves. Recharts takes about
 * 90 ms to draw the dashboard's two charts on the development server, so the
 * dashboard's figures and lists show first and the charts follow (PERF-1).
 */
export function NextFrame({ height, children }: { height: number; children: ReactNode }) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    // An update from a frame callback renders in a later task, after the frame is drawn.
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return drawn ? children : <div style={{ height }} />;
}
