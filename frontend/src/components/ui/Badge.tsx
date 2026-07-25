import React from "react";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "outline" | "destructive" | "success" | "warning" | "info";
  size?: "sm" | "md" | "lg";
}

const variantStyles = {
  default: "bg-sky-500/20 text-sky-400 border-sky-500/30",
  outline: "bg-transparent border-slate-700 text-slate-300",
  destructive: "bg-rose-500/20 text-rose-400 border-rose-500/30",
  success: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  warning: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  info: "bg-sky-500/20 text-sky-400 border-sky-500/30",
};

const sizeStyles = {
  sm: "px-2 py-0.5 text-[10px]",
  md: "px-2.5 py-1 text-xs",
  lg: "px-3 py-1.5 text-sm",
};

export const Badge: React.FC<BadgeProps> = ({
  className = "",
  variant = "default",
  size = "md",
  children,
  ...props
}) => (
  <span
    className={`
      inline-flex items-center font-mono font-medium border rounded-full
      ${variantStyles[variant]} ${sizeStyles[size]} ${className}
    `}
    {...props}
  >
    {children}
  </span>
);