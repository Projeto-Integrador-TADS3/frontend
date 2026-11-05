import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** Shared look of every control in the filters bar. */
export const filterTriggerClass =
  "inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export interface SearchableOption {
  value: string;
  label: string;
  description?: string;
}

interface SearchableSelectProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  options: SearchableOption[];
  /** Shown on the trigger and as the "clear" option (e.g. "Todos os clientes"). */
  allLabel: string;
  searchPlaceholder: string;
  emptyText?: string;
  icon?: ReactNode;
  loading?: boolean;
  className?: string;
}

/** Single select with type-to-search (Popover + cmdk). */
export const SearchableSelect = ({
  value,
  onChange,
  options,
  allLabel,
  searchPlaceholder,
  emptyText = "Nenhum resultado.",
  icon,
  loading,
  className,
}: SearchableSelectProps) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const triggerLabel = selected?.label ?? (value && loading ? "Carregando..." : allLabel);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            filterTriggerClass,
            "min-w-0 justify-between",
            value && "border-foreground/40 bg-accent/40",
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {icon}
            <span className={cn("truncate", !value && "text-muted-foreground")}>{triggerLabel}</span>
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{loading ? "Carregando..." : emptyText}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__all__"
                keywords={[allLabel]}
                onSelect={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
              >
                <Check className={cn("mr-2 h-4 w-4", value ? "opacity-0" : "opacity-100")} />
                <span className="text-muted-foreground">{allLabel}</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  keywords={[option.label, option.description ?? ""]}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4 shrink-0",
                      option.value === value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block truncate">{option.label}</span>
                    {option.description && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {option.description}
                      </span>
                    )}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

interface MultiSelectProps {
  label: string;
  value: number[];
  onChange: (value: number[]) => void;
  options: { value: number; label: string }[];
  className?: string;
}

/** Checkbox list in a popover; the trigger summarizes the selection. */
export const MultiSelect = ({ label, value, onChange, options, className }: MultiSelectProps) => {
  const selectedLabels = options.filter((option) => value.includes(option.value)).map((o) => o.label);
  const summary =
    selectedLabels.length === 0
      ? null
      : selectedLabels.length === 1
      ? selectedLabels[0]
      : `${selectedLabels.length} selecionados`;

  const toggle = (option: number) =>
    onChange(
      value.includes(option)
        ? value.filter((item) => item !== option)
        : [...value, option].sort((a, b) => a - b),
    );

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(filterTriggerClass, summary && "border-foreground/40 bg-accent/40", className)}
        >
          <span className={cn(!summary && "text-muted-foreground")}>{label}</span>
          {summary && <span className="font-medium">· {summary}</span>}
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-1" align="start">
        <ul role="listbox" aria-multiselectable="true" aria-label={label}>
          {options.map((option) => {
            const checked = value.includes(option.value);
            return (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={checked}
                  onClick={() => toggle(option.value)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-sm border border-foreground/60",
                      checked && "bg-foreground text-background",
                    )}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="mt-1 w-full rounded-md border-t border-border px-2 py-1.5 text-left text-xs text-muted-foreground hover:text-foreground"
          >
            Limpar seleção
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
};

interface DebouncedSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  delay?: number;
  className?: string;
}

/** Text input that reports changes after `delay` ms; follows external resets of `value`. */
export const DebouncedSearchInput = ({
  value,
  onChange,
  placeholder = "Buscar...",
  delay = 300,
  className,
}: DebouncedSearchInputProps) => {
  const [text, setText] = useState(value);
  const lastSent = useRef(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // External change (e.g. "Limpar filtros", back button): adopt it.
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text === lastSent.current) return;
    const timer = window.setTimeout(() => {
      lastSent.current = text;
      onChangeRef.current(text);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [text, delay]);

  return (
    <div
      className={cn(
        "flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 focus-within:border-foreground",
        className,
      )}
    >
      <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={() => setText("")}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Limpar busca"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
