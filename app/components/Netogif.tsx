"use client";

import { useEffect, useState } from "react";

type NetogifProps = {
  className?: string;
  interval?: number;
  alt?: string;
};

export default function Netogif({
  className = "h-auto w-full",
  interval = 250,
  alt = "歩くnato-san",
}: NetogifProps) {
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
      src={`/assets/characters/nato${frame + 1}.png`}
    />
  );
}
