import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "destructive" | "success" | "secondary";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
}

const variantStyles = {
  default: "bg-sky-500 hover:bg-sky-600 text-slate-950 border-sky-500 shadow-lg shadow-sky-500/20",
  outline: "bg-transparent hover:bg-sky-500/10 text-sky-400 border-sky-500/30",
  ghost: "bg-transparent hover:bg-slate-800/50 text-slate-300 border-transparent",
  destructive: "bg-rose-500 hover:bg-rose-600 text-slate-100 border-rose-500 shadow-lg shadow-rose-500/20",
  success: "bg-emerald-500 hover:bg-emerald-600 text-slate-100 border-emerald-500 shadow-lg shadow-emerald-500/20",
  secondary: "bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700",
};

const sizeStyles = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2 text-sm gap-2",
  lg: "px-6 py-3 text-base gap-2.5",
  icon: "p-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "default", size = "md", loading = false, icon, iconPosition = "left", children, disabled, ...props }, ref) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        className={`
          inline-flex items-center justify-center font-medium font-mono rounded-xl border
          transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950
          disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]
          ${variantStyles[variant]} ${sizeStyles[size]} ${className}
        `}
        disabled={isDisabled}
        aria-busy={loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {!loading && icon && iconPosition === "left" && <span className="flex-shrink-0">{icon}</span>}
        <span className={loading ? "opacity-0" : ""}>{children}</span>
        {!loading && icon && iconPosition === "right" && <span className="flex-shrink-0">{icon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";