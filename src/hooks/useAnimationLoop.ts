import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

export function useAnimationLoop() {
  const lastTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const updateState = useGameStore((state) => state.updateState);
  const status = useGameStore((state) => state.status);

  useEffect(() => {
    if (status !== 'running') {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    lastTimeRef.current = performance.now();

    const animate = (currentTime: number) => {
      const deltaTime = (currentTime - lastTimeRef.current) / 1000;
      lastTimeRef.current = currentTime;

      updateState(deltaTime);
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [status, updateState]);
}
