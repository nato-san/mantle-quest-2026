"use client";

import { useEffect, useState } from "react";

type TakimigifProps = {
  className?: string;
  interval?: number;
  alt?: string;
};

export default function Takimigif({
  className = "h-auto w-full",
  interval = 250,
  alt = "縦に揺れるtakimi",
}: TakimigifProps) {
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
      src={`/assets/characters/bosses/takimi_${frame + 1}.png`}
    />
  );
}
