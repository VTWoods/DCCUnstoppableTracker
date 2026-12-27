import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import { DIFFICULTY_PRESETS } from "../types/campaign";

const CUSTOM_SENTINEL = "__custom__";

function isPresetValue(val: string): boolean {
  return (DIFFICULTY_PRESETS as readonly string[]).includes(val);
}

interface DifficultySelectProps {
  id: string;
  value: string;
  onChange: (nextValue: string) => void;
  variant: "sheet" | "modal";
}

export function DifficultySelect({
  id,
  value,
  onChange,
  variant,
}: DifficultySelectProps) {
  const [customMode, setCustomMode] = useState(
    () => value.trim() !== "" && !isPresetValue(value)
  );

  useEffect(() => {
    if (value.trim() !== "" && !isPresetValue(value)) {
      setCustomMode(true);
    } else if (isPresetValue(value)) {
      setCustomMode(false);
    }
  }, [value]);

  if (customMode) {
    return (
      <div className="flex items-center gap-1">
        <input
          id={id}
          type="text"
          autoFocus
          value={value}
          placeholder="Custom difficulty..."
          onChange={(e) => onChange(e.target.value)}
          className={
            variant === "sheet"
              ? "dcc-input min-w-0 flex-1 px-2.5 pt-0.5 pb-2 text-base font-semibold"
              : "min-w-0 flex-1 rounded border px-3 py-2 text-sm font-medium outline-none"
          }
          style={
            variant === "modal"
              ? {
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-input)",
                  color: "var(--text-primary)",
                }
              : undefined
          }
        />
        <button
          type="button"
          title="Choose from standard difficulties"
          aria-label="Choose from standard difficulties"
          onClick={() => {
            setCustomMode(false);
            if (!isPresetValue(value)) {
              onChange("Normal");
            }
          }}
          className="no-print mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border hover:opacity-80"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-surface-alt)",
            color: "var(--text-secondary)",
          }}
        >
          <List className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const selectedValue = isPresetValue(value) ? value : "Normal";

  return (
    <div className="relative flex items-center">
      <select
        id={id}
        value={selectedValue}
        onChange={(e) => {
          const picked = e.target.value;
          if (picked === CUSTOM_SENTINEL) {
            setCustomMode(true);
            onChange("");
          } else {
            onChange(picked);
          }
        }}
        className={
          variant === "sheet"
            ? "dcc-input w-full cursor-pointer appearance-none px-2.5 pt-0.5 pr-8 pb-2 text-base font-semibold"
            : "w-full cursor-pointer appearance-none rounded border px-3 py-2 pr-8 text-sm font-medium outline-none"
        }
        style={
          variant === "modal"
            ? {
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-input)",
                color: "var(--text-primary)",
              }
            : undefined
        }
      >
        {DIFFICULTY_PRESETS.map((preset) => (
          <option
            key={preset}
            value={preset}
            style={{
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            {preset}
          </option>
        ))}
        <option
          value={CUSTOM_SENTINEL}
          style={{
            backgroundColor: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          Custom…
        </option>
      </select>
      <ChevronDown
        aria-hidden="true"
        className="no-print pointer-events-none absolute right-2.5 h-4 w-4"
        style={{ color: "var(--text-secondary)" }}
      />
    </div>
  );
}
