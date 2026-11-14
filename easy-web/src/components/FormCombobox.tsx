import { useState, type ReactNode } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface FormComboboxOption {
  value: string;
  label: string;
  /** Segunda linha (modelo, CNPJ…). Também entra na busca. */
  description?: string;
  /** Termos extras para a busca (ex.: CNPJ só com dígitos). */
  keywords?: string[];
  disabled?: boolean;
}

interface FormComboboxProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: FormComboboxOption[];
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** Ação no fim da lista, ex.: "Cadastrar novo". */
  footer?: (close: () => void) => ReactNode;
  className?: string;
  size?: "md" | "sm";
}

const stripAccents = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// O cmdk compara letra a letra: sem isto, "amperimetro" não acha "Amperímetro".
const searchTerms = (option: FormComboboxOption) => {
  const terms = [option.label, option.description ?? "", ...(option.keywords ?? [])].filter(Boolean);
  return [...terms, ...terms.map(stripAccents)];
};

/** Select de formulário com busca por digitação (Popover + cmdk). Ignora acentos. */
const FormCombobox = ({
  id,
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder = "Buscar...",
  emptyText = "Nenhum resultado.",
  disabled,
  footer,
  className,
  size = "md",
}: FormComboboxProps) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-background text-left text-sm outline-none transition-colors focus:border-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
            size === "md" ? "px-4 py-3" : "px-3 py-2",
            className,
          )}
        >
          <span className="min-w-0">
            <span className={cn("block truncate", !selected && "text-muted-foreground")}>
              {selected?.label ?? placeholder}
            </span>
            {selected?.description && (
              <span className="block truncate text-xs text-muted-foreground">{selected.description}</span>
            )}
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[280px] p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  keywords={searchTerms(option)}
                  onSelect={() => {
                    onChange(option.value);
                    close();
                  }}
                >
                  <Check
                    className={cn("mr-2 h-4 w-4 shrink-0", option.value === value ? "opacity-100" : "opacity-0")}
                  />
                  <span className="min-w-0">
                    <span className="block truncate">{option.label}</span>
                    {option.description && (
                      <span className="block truncate text-xs text-muted-foreground">{option.description}</span>
                    )}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          {footer && <div className="border-t border-border p-1">{footer(close)}</div>}
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default FormCombobox;
