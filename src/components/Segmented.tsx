import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

type SegmentedProps<T extends string> = {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
  variant?: "chips" | "bar";
  disabled?: boolean;
};

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  variant = "chips",
  disabled = false,
}: SegmentedProps<T>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = options.findIndex((option) => option.value === value);

  function moveFocusAndSelect(nextIndex: number) {
    const next = options[nextIndex];
    if (!next || disabled) return;
    onChange(next.value);
    buttonRefs.current[nextIndex]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (disabled || options.length === 0) return;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      moveFocusAndSelect((index + 1) % options.length);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      moveFocusAndSelect((index - 1 + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocusAndSelect(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocusAndSelect(options.length - 1);
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={
        variant === "bar" ? "flex rounded-full border bg-card p-1 text-sm" : "flex flex-wrap gap-2"
      }
    >
      {options.map((option, index) => {
        const selected = value === option.value;
        const isTabStop = selected || (activeIndex === -1 && index === 0);

        return (
          <button
            key={option.value}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={isTabStop ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={
              variant === "bar"
                ? cn(
                    "rounded-full px-3 py-1 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )
                : cn(
                    "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-card text-foreground hover:bg-secondary",
                  )
            }
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
