import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface ArknightsCardProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "hero" | "featured";
  interactive?: boolean;
}

export function ArknightsCard({
  children,
  className,
  variant = "default",
  interactive = true,
}: ArknightsCardProps) {
  const variantStyles = {
    default: "",
    hero: "arknights-hero-card",
    featured: "arknights-featured-card",
  };

  return (
    <div
      className={cn(
        "arknights-card",
        variantStyles[variant],
        interactive && "cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}