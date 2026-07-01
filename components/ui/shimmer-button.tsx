"use client";

import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface ShimmerButtonProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  shimmerColor?: string;
  shimmerSize?: string;
  borderRadius?: string;
  shimmerDuration?: string;
  background?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export function ShimmerButton({
  children,
  className,
  onClick,
  shimmerColor = "#ffffff",
  shimmerSize = "110%",
  borderRadius = "100px",
  shimmerDuration = "3s",
  background = "rgba(0, 0, 0, 1)",
  type = "button",
  disabled = false,
  ...props
}: ShimmerButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "relative overflow-hidden rounded-lg px-6 py-2 text-white transition-all duration-300 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
      onClick={onClick}
      disabled={disabled}
      style={{
        borderRadius,
        background,
      }}
      {...props}
    >
      <div
        className="absolute inset-0 overflow-visible"
        style={{
          background: `linear-gradient(90deg, transparent, ${shimmerColor}, transparent)`,
          backgroundSize: shimmerSize,
          animation: `shimmer ${shimmerDuration} infinite`,
        }}
      />
      <span className="relative z-10">{children}</span>
    </button>
  );
};
