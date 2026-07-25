import React from "react";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular";
  width?: string | number;
  height?: string | number;
  animation?: "pulse" | "wave" | "none";
}

const variantStyles = {
  text: "rounded",
  circular: "rounded-full",
  rectangular: "rounded-lg",
};

const animationStyles = {
  pulse: "animate-pulse",
  wave: "animate-shimmer",
  none: "",
};

export const Skeleton: React.FC<SkeletonProps> = ({
  className = "",
  variant = "text",
  width = "100%",
  height = "1rem",
  animation = "pulse",
  ...props
}) => (
  <div
    className={`
      bg-slate-800
      ${variantStyles[variant]}
      ${animationStyles[animation]}
      ${className}
    `}
    style={{ width, height }}
    aria-hidden="true"
    {...props}
  />
);