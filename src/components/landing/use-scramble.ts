import { useEffect, useRef, useState } from "react";

const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const DURATION = 450; // milliseconds

/** When `text` changes, the new letters settle into place from left to right. */
export function useScramble(text: string): string {
  const [shown, setShown] = useState(text);
  const first = useRef(true);

  useEffect(() => {
    if (first.current || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      first.current = false;
      setShown(text);
      return;
    }
    // Measured by the clock, not by counting steps, so a slow computer finishes on time too.
    const start = performance.now();
    const timer = setInterval(() => {
      const settled = Math.ceil(((performance.now() - start) / DURATION) * text.length);
      const loose = [...text.slice(settled)].map((letter) =>
        letter === " " ? " " : LETTERS[Math.floor(Math.random() * LETTERS.length)],
      );
      setShown(text.slice(0, settled) + loose.join(""));
      if (settled >= text.length) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [text]);

  return shown;
}
