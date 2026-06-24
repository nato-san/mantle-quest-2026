"use client";

import { useEffect, useState } from "react";

type UmeegifProps = {
  className?: string;
  interval?: number;
  alt?: string;
};

export default function Umeegif({
  className = "h-auto w-full",
  interval = 250,
  alt = "歩くうめぇ",
}: UmeegifProps) {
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
      src={`/assets/characters/bosses/umee_${frame + 1}.png`}
    />
  );
}
