/**
 * useKeyboard Hook
 * Tracks which movement keys are currently pressed.
 * Returns a ref (not state) to avoid unnecessary re-renders.
 */

import { useEffect, useRef } from 'react';

const MOVE_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'w', 'a', 's', 'd',
  'W', 'A', 'S', 'D',
]);

export const useKeyboard = () => {
  // Use a ref so we don't trigger re-renders on every keypress
  const keysRef = useRef(new Set());

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (MOVE_KEYS.has(e.key)) {
        e.preventDefault(); // prevent page scroll
        keysRef.current.add(e.key.toLowerCase());
      }
    };

    const handleKeyUp = (e) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    // Clear keys when window loses focus (prevent stuck keys)
    const handleBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  return keysRef;
};
