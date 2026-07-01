import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  intensity?: "low" | "medium" | "high";
}

export function GlassCard({
  children,
  className,
  intensity = "medium",
}: GlassCardProps) {
  // Photo Planner design tokens
  const intensityMap = {
    low: {
      background: "rgba(255, 255, 255, 0.5)",
      backdropFilter: "blur(12px)",
      border: "rgba(255, 255, 255, 0.15)",
      shadow: "var(--shadow-1)",
    },
    medium: {
      background: "rgba(255, 255, 255, 0.7)",
      backdropFilter: "blur(20px)",
      border: "rgba(255, 255, 255, 0.2)",
      shadow: "var(--shadow-2)",
    },
    high: {
      background: "rgba(255, 255, 255, 0.85)",
      backdropFilter: "blur(28px)",
      border: "rgba(255, 255, 255, 0.25)",
      shadow: "var(--shadow-3)",
    },
  };

  const style = intensityMap[intensity];

  return (
    <div
      className={cn("transition-all duration-300 ease-out", className)}
      style={{
        background: style.background,
        backdropFilter: style.backdropFilter,
        WebkitBackdropFilter: style.backdropFilter,
        border: `1px solid ${style.border}`,
        borderRadius: "var(--radius-component)",
        boxShadow: style.shadow,
      }}
    >
      {children}
    </div>
  );
}
