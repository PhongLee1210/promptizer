"use client";

import { useEffect, useState } from "react";

interface Fragment {
  text: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
}

const PLACED: Fragment[] = [
  { text: "pls make it better", x: 4, y: 8, size: 0.9, opacity: 0.09 },
  { text: "sửa giúp mình cái này", x: 68, y: 6, size: 0.8, opacity: 0.07 },
  { text: "umm so basically", x: 30, y: 4, size: 0.85, opacity: 0.06 },
  { text: "fix this??", x: 84, y: 18, size: 1, opacity: 0.08 },
  { text: "make it pop lol", x: 10, y: 22, size: 0.8, opacity: 0.06 },
  { text: "viết đại thôi", x: 58, y: 16, size: 0.75, opacity: 0.05 },
  { text: "idk just clean it up", x: 78, y: 34, size: 0.85, opacity: 0.07 },
  { text: "cái này sao vậy", x: 6, y: 40, size: 0.9, opacity: 0.08 },
  { text: "help???", x: 88, y: 48, size: 1.1, opacity: 0.09 },
  { text: "giúp mình với", x: 14, y: 55, size: 0.8, opacity: 0.06 },
  { text: "sorry bad english", x: 34, y: 60, size: 0.85, opacity: 0.07 },
  { text: "asap pls", x: 66, y: 52, size: 1, opacity: 0.08 },
  { text: "no idea what im doing", x: 82, y: 66, size: 0.8, opacity: 0.06 },
  { text: "hoàn thiện giúp nhé", x: 8, y: 72, size: 0.75, opacity: 0.05 },
  { text: "just make it work", x: 40, y: 76, size: 0.9, opacity: 0.07 },
  { text: "why is this broken", x: 72, y: 80, size: 0.85, opacity: 0.07 },
  { text: "tóm lại là vậy", x: 20, y: 88, size: 0.8, opacity: 0.06 },
  { text: "rewrite this idk", x: 56, y: 90, size: 0.85, opacity: 0.07 },
  { text: "kinda urgent??", x: 90, y: 86, size: 0.75, opacity: 0.05 },
  { text: "make sense? no", x: 46, y: 30, size: 0.7, opacity: 0.045 },
];

const SWAP_POOL = [
  "pls make it better",
  "umm so basically",
  "fix this??",
  "make it pop lol",
  "idk just clean it up",
  "help???",
  "asap pls",
  "sorry bad english",
  "no idea what im doing",
  "just make it work",
  "why is this broken",
  "rewrite this idk",
  "kinda urgent??",
  "sửa giúp mình",
  "viết đại thôi",
  "cái này sao vậy",
  "giúp mình với",
  "tóm lại là vậy",
  "hoàn thiện giúp nhé",
  "mình gà lắm",
];

const SWAP_COUNT = 4;
const SWAP_MS = 2000;

export function HeroField() {
  const [fragments, setFragments] = useState(PLACED);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = setInterval(() => {
      setFragments((previous) => {
        const next = [...previous];
        for (let swap = 0; swap < SWAP_COUNT; swap += 1) {
          const index = Math.floor(Math.random() * next.length);
          const pool = SWAP_POOL.filter((candidate) => candidate !== next[index]!.text);
          next[index] = { ...next[index]!, text: pool[Math.floor(Math.random() * pool.length)]! };
        }
        return next;
      });
    }, SWAP_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hero-field" aria-hidden="true">
      {fragments.map((fragment, index) => (
        <span
          key={`${index}-${fragment.text}`}
          className="hero-field-frag"
          style={{
            left: `${fragment.x}%`,
            top: `${fragment.y}%`,
            fontSize: `${fragment.size}rem`,
            opacity: fragment.opacity,
          }}
        >
          {fragment.text}
        </span>
      ))}
    </div>
  );
}
