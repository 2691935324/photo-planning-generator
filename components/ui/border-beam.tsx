"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface BorderBeamProps {
  className?: string;
  size?: number;
  duration?: number;
  borderWidth?: number;
  colorFrom?: string;
  colorTo?: string;
  delay?: number;
}

export function BorderBeam({
  className,
  size = 200,
  duration = 15,
  borderWidth = 1.5,
  colorFrom = "#ffaa40",
  colorTo = "#9c40ff",
  delay = 0,
}: BorderBeamProps) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      setMousePosition({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    };

    const element = document.querySelector(`.${className?.split(" ")[0]}`);
    element?.addEventListener("mousemove", handleMouseMove as EventListener);

    return () => {
      element?.removeEventListener("mousemove", handleMouseMove as EventListener);
    };
  }, [className]);

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]",
        className
      )}
      style={{
        background: `conic-gradient(from 0deg at ${mousePosition.x}px ${mousePosition.y}px, transparent 0deg, ${colorFrom} ${size}deg, ${colorTo} ${size * 2}deg, transparent ${size * 3}deg)`,
        animation: `border-beam ${duration}s linear infinite`,
        animationDelay: `${delay}s`,
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          border: `${borderWidth}px solid transparent`,
        }}
      />
    </div>
  );
};
