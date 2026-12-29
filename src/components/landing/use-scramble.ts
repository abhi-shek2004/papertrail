import { useEffect, useRef, useState } from "react";

const LETTERS = "abcdefghijklmnopqrstuvwxyz";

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
    let settled = 0;
    const timer = setInterval(() => {
      settled += 2;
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
