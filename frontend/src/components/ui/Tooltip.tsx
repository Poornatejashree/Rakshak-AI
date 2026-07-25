import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

interface TooltipProviderProps {
  children: React.ReactNode;
}

const TooltipProvider: React.FC<TooltipProviderProps> = ({ children }) => {
  return <>{children}</>;
};

interface TooltipTriggerProps {
  asChild?: boolean;
  children: React.ReactElement<Record<string, unknown>>;
}

const TooltipTrigger: React.FC<TooltipTriggerProps> = ({ asChild = true, children }) => {
  if (asChild && React.isValidElement(children)) {
    const childProps = children.props as Record<string, unknown>;
    return React.cloneElement(children, {
      ...childProps,
      "aria-describedby": childProps["aria-describedby"],
    });
  }
  return <div>{children}</div>;
};

interface TooltipContentProps {
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  className?: string;
  sideOffset?: number;
}

const TooltipContent: React.FC<TooltipContentProps> = ({
  children,
  side = "bottom",
  align = "center",
  className = "",
  sideOffset = 8,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const tooltipId = useRef(`tooltip-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const handleMouseEnter = () => setIsOpen(true);
    const handleMouseLeave = () => setIsOpen(false);
    const handleFocus = () => setIsOpen(true);
    const handleBlur = () => setIsOpen(false);

    trigger.addEventListener("mouseenter", handleMouseEnter);
    trigger.addEventListener("mouseleave", handleMouseLeave);
    trigger.addEventListener("focus", handleFocus);
    trigger.addEventListener("blur", handleBlur);

    return () => {
      trigger.removeEventListener("mouseenter", handleMouseEnter);
      trigger.removeEventListener("mouseleave", handleMouseLeave);
      trigger.removeEventListener("focus", handleFocus);
      trigger.removeEventListener("blur", handleBlur);
    };
  }, []);

  const sideStyles = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  const alignStyles = {
    start: { top: "left-0", bottom: "left-0", left: "top-0", right: "top-0" },
    center: { top: "left-1/2 -translate-x-1/2", bottom: "left-1/2 -translate-x-1/2", left: "top-1/2 -translate-y-1/2", right: "top-1/2 -translate-y-1/2" },
    end: { top: "right-0", bottom: "right-0", left: "bottom-0", right: "bottom-0" },
  };

  if (!isOpen) return null;

  const content = (
    <div
      ref={contentRef}
      id={tooltipId.current}
      role="tooltip"
      className={`
        absolute z-50 px-3 py-2 text-xs font-mono text-slate-100 bg-slate-900 border border-slate-700 rounded-lg shadow-xl
        whitespace-nowrap animate-fade-in
        ${sideStyles[side]} ${alignStyles[align][side as keyof typeof alignStyles.start]}
        ${className}
      `}
      style={{ margin: sideOffset }}
    >
      {children}
      <div
        className={`
          absolute w-0 h-0 border-4 border-transparent
          ${side === "top" ? "bottom-[-8px] left-1/2 -translate-x-1/2 border-t-slate-900" : ""}
          ${side === "bottom" ? "top-[-8px] left-1/2 -translate-x-1/2 border-b-slate-900" : ""}
          ${side === "left" ? "right-[-8px] top-1/2 -translate-y-1/2 border-l-slate-900" : ""}
          ${side === "right" ? "left-[-8px] top-1/2 -translate-y-1/2 border-r-slate-900" : ""}
        `}
        aria-hidden="true"
      />
    </div>
  );

  return createPortal(
    <div ref={triggerRef} className="relative inline-block">
      {React.Children.only(children as React.ReactElement)}
      {content}
    </div>,
    document.body
  );
};

export { TooltipProvider, TooltipTrigger, TooltipContent };
export { TooltipContent as Tooltip };