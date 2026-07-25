import React, { useContext, useMemo, useState } from "react";

interface DropdownMenuContextValue {
  isOpen: boolean;
  toggleOpen: () => void;
  close: () => void;
}

const DropdownMenuContext = React.createContext<DropdownMenuContextValue | null>(null);

interface DropdownMenuProps {
  children: React.ReactNode;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);

  const value = useMemo(
    () => ({
      isOpen,
      toggleOpen: () => setIsOpen((prev) => !prev),
      close: () => setIsOpen(false),
    }),
    [isOpen]
  );

  return (
    <DropdownMenuContext.Provider value={value}>
      <div className="relative inline-flex">{children}</div>
    </DropdownMenuContext.Provider>
  );
};

interface DropdownMenuTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  children: React.ReactElement;
}

export const DropdownMenuTrigger: React.FC<DropdownMenuTriggerProps> = ({
  asChild = true,
  children,
  onClick,
  ...props
}) => {
  const context = useContext(DropdownMenuContext);

  if (!context) {
    return null;
  }

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    context.toggleOpen();
  };

  if (asChild && React.isValidElement(children)) {
    const childProps = children.props as Record<string, unknown>;
    const mergedProps = {
      ...childProps,
      ...props,
      onClick: handleClick,
    } as React.HTMLAttributes<HTMLElement> & Record<string, unknown>;
    return React.cloneElement(children, mergedProps);
  }

  return (
    <button type="button" onClick={handleClick} {...props}>
      {children}
    </button>
  );
};

interface DropdownMenuContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  align?: "start" | "end";
}

export const DropdownMenuContent: React.FC<DropdownMenuContentProps> = ({
  children,
  className = "",
  align = "start",
  ...props
}) => {
  const context = useContext(DropdownMenuContext);

  if (!context?.isOpen) {
    return null;
  }

  return (
    <div
      className={`absolute ${align === "end" ? "right-0" : "left-0"} mt-2 z-50 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const DropdownMenuItem: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  className = "",
  children,
  ...props
}) => (
  <button type="button" className={`w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800 ${className}`} {...props}>
    {children}
  </button>
);

export const DropdownMenuSeparator: React.FC<React.HTMLAttributes<HTMLHRElement>> = ({
  className = "",
  ...props
}) => <hr className={`border-slate-700 ${className}`} {...props} />;
