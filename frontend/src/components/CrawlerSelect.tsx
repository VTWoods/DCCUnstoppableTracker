import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import { CRAWLER_GROUPS, CRAWLER_PRESETS } from "../types/campaign";

const CUSTOM_SENTINEL = "__custom__";

function isPresetCrawler(val: string): boolean {
  return (CRAWLER_PRESETS as readonly string[]).includes(val);
}

interface CrawlerSelectProps {
  id: string;
  value: string;
  onChange: (nextValue: string) => void;
  variant: "sheet" | "modal";
}

export function CrawlerSelect({
  id,
  value,
  onChange,
  variant,
}: CrawlerSelectProps) {
  const [customMode, setCustomMode] = useState(
    () => value.trim() !== "" && !isPresetCrawler(value)
  );

  useEffect(() => {
    if (value.trim() !== "" && !isPresetCrawler(value)) {
      setCustomMode(true);
    } else if (isPresetCrawler(value)) {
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
          placeholder="Custom crawler name..."
          onChange={(e) => onChange(e.target.value)}
          className={
            variant === "sheet"
              ? "dcc-input min-w-0 flex-1 px-2.5 pt-0.5 pb-1.5 text-sm font-semibold"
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
          title="Choose from official crawlers"
          aria-label="Choose from official crawlers"
          onClick={() => {
            setCustomMode(false);
            if (!isPresetCrawler(value)) {
              onChange("");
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

  const selectedValue = isPresetCrawler(value) ? value : "";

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
            ? "dcc-input w-full cursor-pointer appearance-none px-2.5 pt-0.5 pr-8 pb-1.5 text-sm font-semibold"
            : "w-full cursor-pointer appearance-none rounded border px-3 py-2 pr-8 text-sm font-medium outline-none"
        }
        style={
          variant === "modal"
            ? {
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-input)",
                color: selectedValue
                  ? "var(--text-primary)"
                  : "var(--text-placeholder)",
              }
            : {
                color: selectedValue
                  ? "var(--text-primary)"
                  : "var(--text-placeholder)",
              }
        }
      >
        <option
          value=""
          style={{
            backgroundColor: "var(--bg-surface)",
            color: "var(--text-placeholder)",
          }}
        >
          Select crawler…
        </option>
        {CRAWLER_GROUPS.map((group) => (
          <optgroup
            key={group.label}
            label={group.label}
            style={{
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-secondary)",
            }}
          >
            {group.crawlers.map((crawler) => (
              <option
                key={crawler}
                value={crawler}
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-primary)",
                }}
              >
                {crawler}
              </option>
            ))}
          </optgroup>
        ))}
        <option
          value={CUSTOM_SENTINEL}
          style={{
            backgroundColor: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          Custom / Build Your Own…
        </option>
      </select>
      <ChevronDown
        aria-hidden="true"
        className="no-print pointer-events-none absolute right-2 h-4 w-4"
        style={{ color: "var(--text-secondary)" }}
      />
    </div>
  );
}
