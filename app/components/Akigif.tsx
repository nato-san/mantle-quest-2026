"use client";

import { useEffect, useState } from "react";

type AkigifProps = {
  className?: string;
  interval?: number;
  alt?: string;
};

export default function Akigif({
  className = "h-auto w-full",
  interval = 250,
  alt = "踊るAki",
}: AkigifProps) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % 2);
    }, interval);

    return () => window.clearInterval(timer);
  }, [interval]);

  return (
    <img
      alt={alt}
      className={`select-none object-contain ${className}`}
      draggable={false}
      src={`/assets/characters/bosses/aki_${frame + 1}.png`}
    />
  );
}
