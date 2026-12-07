import { useEffect, useRef, useState } from 'react';
import type { SageHandle, SagePose } from './sageRuntime';

interface Props {
  pose: SagePose;
  className?: string;
}

/** Renders the supplied Rive sage, unchanged, and plays the requested pose. */
export function SageMascot({ pose, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<SageHandle | null>(null);
  const poseRef = useRef(pose);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    poseRef.current = pose;
    handleRef.current?.setPose(pose);
  }, [pose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let observer: ResizeObserver | null = null;

    // Loaded on demand so the Rive runtime doesn't hold up the first paint.
    import('./sageRuntime')
      .then(({ mountSage }) => mountSage(canvas, poseRef.current))
      .then((handle) => {
        if (disposed) return handle.destroy();
        handleRef.current = handle;
        handle.setPose(poseRef.current);
        observer = new ResizeObserver(() => handle.resize());
        observer.observe(canvas);
        setReady(true);
      })
      .catch((err) => {
        console.error('Sage mascot failed to load', err);
        if (!disposed) setFailed(true);
      });

    return () => {
      disposed = true;
      observer?.disconnect();
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        opacity: ready && !failed ? 1 : 0,
        transition: 'opacity 600ms ease-out',
      }}
    />
  );
}
