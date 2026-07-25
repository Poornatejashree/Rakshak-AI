import React, { useState, useRef, useEffect } from "react";

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> {
  label?: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  options: SelectOption[];
  triggerClassName?: string;
  contentClassName?: string;
  value?: string;
  onChange?: (value: string) => void;
  onValueChange?: (value: string) => void;
}

interface SelectTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

interface SelectValueProps {
  placeholder?: string;
  value?: string;
  options: SelectOption[];
}

interface SelectContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  ref?: React.RefObject<HTMLDivElement | null>;
}

interface SelectItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  disabled?: boolean;
}

interface SelectSeparatorProps extends React.HTMLAttributes<HTMLHRElement> {}

// Select Trigger
export const SelectTrigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(
  ({ className = "", children, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      role="combobox"
      aria-expanded="false"
      aria-haspopup="listbox"
      className={`
        w-full flex items-center justify-between px-4 py-2.5 bg-slate-800/50 border rounded-xl text-slate-100
        transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950
        hover:border-sky-500/50 hover:bg-sky-500/5
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  )
);
SelectTrigger.displayName = "SelectTrigger";

// Select Value
export const SelectValue: React.FC<SelectValueProps> = ({ placeholder, value, options }) => {
  const selectedOption = options.find((opt) => opt.value === value);
  return (
    <span className={value ? "text-slate-100" : "text-slate-500"}>
      {selectedOption?.label || placeholder}
    </span>
  );
};

// Select Content
export const SelectContent = React.forwardRef<HTMLDivElement, SelectContentProps>(
  ({ children, className = "", ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          relative z-50 w-full max-h-60 overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl shadow-xl
          animate-slide-down ${className}
        `}
        role="listbox"
        {...props}
      >
        {children}
      </div>
    );
  }
);
SelectContent.displayName = "SelectContent";

// Select Item
export const SelectItem = React.forwardRef<HTMLDivElement, SelectItemProps>(
  ({ className = "", value, disabled, children, ...props }, ref) => (
    <div
      ref={ref}
      role="option"
      aria-selected="false"
      aria-disabled={disabled}
      data-value={value}
      className={`
        px-4 py-2.5 text-sm text-slate-300 hover:bg-sky-500/10 hover:text-sky-400
        cursor-pointer transition-colors focus:outline-none focus:bg-sky-500/10 focus:text-sky-400
        ${disabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )
);
SelectItem.displayName = "SelectItem";

// Select Separator
export const SelectSeparator: React.FC<SelectSeparatorProps> = ({ className = "", ...props }) => (
  <hr className={`border-slate-700 my-1 ${className}`} {...props} />
);

// Main Select Component
export const Select: React.FC<SelectProps> = ({
  label,
  error,
  hint,
  placeholder = "Select...",
  options,
  triggerClassName,
  contentClassName,
  className = "",
  id,
  value,
  onChange,
  onValueChange,
  disabled,
  required,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const selectId = id || `select-${Math.random().toString(36).substr(2, 9)}`;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(event.target as Node)) {
        if (contentRef.current && !contentRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setIsOpen(!isOpen);
    }
  };

  const handleItemClick = (optionValue: string) => {
    onChange?.(optionValue);
    onValueChange?.(optionValue);
    setIsOpen(false);
  };

  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="block text-xs font-mono uppercase tracking-wider text-slate-500 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        <SelectTrigger
          ref={triggerRef}
          id={selectId}
          className={triggerClassName}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-required={required}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined}
        >
          <SelectValue placeholder={placeholder} value={value} options={options} />
          <svg className={`w-4 h-4 text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </SelectTrigger>

        {isOpen && (
          <SelectContent ref={contentRef} className={contentClassName}>
            {options.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                onClick={() => !option.disabled && handleItemClick(option.value)}
                className={value === option.value ? "bg-sky-500/10 text-sky-400" : ""}
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        )}
      </div>
      {error && (
        <p id={`${selectId}-error`} className="mt-1.5 text-xs text-rose-400 flex items-center gap-1" role="alert">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" aria-hidden="true" />
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={`${selectId}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
};